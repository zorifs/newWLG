import { yupResolver } from "@hookform/resolvers/yup";
import { CheckBox, CheckBoxOutlineBlank } from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import {
  Alert,
  Checkbox,
  Chip,
  Grid,
  ListItem,
  Stack,
  Typography,
} from "@mui/material";
import axios from "axios";
import { debounce } from "lodash";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import {
  FormProvider,
  RHFRadioGroup,
  RHFTextField,
} from "../../../components/hook-form";
import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import { HOST_API } from "../../../config";
import {
  onlyForMobilePlayOptions,
  rolePermissions,
  rolesRankOrders,
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useToaster from "../../../hooks/useToaster";
import { axiosPost } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { gameListMapper } from "../../../utils/helper";

const CreatePlayerForm = ({
  operators = [],
  isLoggedInUserSuperDis,
  isLoggedInUserDis,
  isLoggedInUserAgent,
  isLoggedInUserOperator,
}) => {
  const { user } = useAuth();
  const [isSubmitted, setIsSubmitted] = useState(false);
  // Form Config
  const addUserFormSchema = yup
    .object({
      userName: yup
        .string()
        .trim("Enter valid username")
        .required("Username is required")
        .min(4, "Username is too short")
        .max(12, "Username is too long - should be at most 12 characters")
        .matches(
          /^[A-Za-z][A-Za-z0-9]*$/,
          "Username must start with a letter, and only contain letters and numbers"
        ),
      password: yup
        .string()
        .trim("Enter valid password")
        .required("Password is required")
        .min(5, "Password is too short - should be at least 5 characters")
        .max(16, "Password is too long - should be at most 16 characters"),
      repeatPassword: yup
        .string()
        .trim("Enter valid repeat password")
        .required("Repeat password is required")
        .min(5, "Password is too short - should be at least 5 characters")
        .max(16, "Password is too long - should be at most 16 characters")
        .oneOf(
          [yup.ref("password")],
          "Repeat password must be same as new password"
        ),
      ...([rolePermissions.ADMIN].includes(user?.roleMask?.roleId)
        ? {
            operator: yup
              .object({
                userName: yup.string().required("Operator is required"),
              })
              .required("Operator is required")
              .nullable(),
          }
        : {}),
      ...([rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
        user?.roleMask?.roleId
      )
        ? {
            superDistributor: yup
              .object({
                userName: yup
                  .string()
                  .required("Super Distributor is required"),
              })
              .required("Super Distributor is required")
              .nullable(),
          }
        : {}),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId)
        ? {
            distributor: yup
              .object({
                userName: yup.string().required("distributor is required"),
              })
              .required("Distributor is required")
              .nullable(),
          }
        : {}),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId)
        ? {
            agent: yup
              .object({
                userName: yup.string().required("Agent is required"),
              })
              .required("Agent is required")
              .nullable(),
          }
        : {}),
      platform: yup.number().required("Platform is required"),
      gameList: yup
        .array(yup.object({ value: yup.number(), label: yup.string() }))
        .nullable()
        .min(1, "Games is required"),
    })
    .required()
    .strict();

  const initialValues = useMemo(() => {
    return {
      userName: "",
      password: "",
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId)
        ? {
            operator: isLoggedInUserOperator ? user : {},
          }
        : {}),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId)
        ? {
            superDistributor: isLoggedInUserSuperDis ? user : {},
          }
        : {}),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId)
        ? {
            distributor: isLoggedInUserDis ? user : {},
          }
        : {}),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
      ].includes(user?.roleMask?.roleId)
        ? {
            agent: isLoggedInUserAgent ? user : {},
          }
        : {}),
      platform: 2,
      gameList: [],
    };
  }, [
    isLoggedInUserOperator,
    isLoggedInUserAgent,
    user,
    isLoggedInUserDis,
    isLoggedInUserSuperDis,
  ]);

  // Hooks
  const { toaster } = useToaster();

  // Constants
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(addUserFormSchema),
  });

  const {
    handleSubmit,
    watch,
    reset,
    formState: { errors },
    clearErrors,
    setError,
    setValue,
  } = methods;

  const [superDistributors, isSuperDisLoading, fetchSuperDistributors] =
    useMetaData(apiRouter.GET_SUPER_DISTRIBUTORS, {}, true, false, false, true);

  const [distributors, isDistributorsLoading, fetchDistributors] = useMetaData(
    apiRouter.GET_DISTRIBUTORS,
    {},
    true,
    false,
    true
  );

  const [agents, isAgentsLoading, fetchAgents] = useMetaData(
    apiRouter.GET_AGENTS,
    {},
    true,
    false,
    true
  );

  const operator = watch("operator");
  const superDistributor = watch("superDistributor");
  const distributor = watch("distributor");
  const selectedAgent = watch("agent");
  const selectedGameList = watch("gameList");
  const UNIVERSAL_ID = 9999999999;

  // Effects
  useEffect(() => {
    if (operator && (operator?.id || operator?.userId)) {
      fetchSuperDistributors({
        operatorId: operator?.id || operator?.userId,
        status: 1,
      });
    }
  }, [operator]);

  useEffect(() => {
    if (superDistributor && superDistributor?.userId) {
      fetchDistributors({
        superDistributorId: superDistributor?.userId,
        status: 1,
      });
    }
  }, [superDistributor]);

  useEffect(() => {
    if (distributor && distributor?.userId) {
      fetchAgents({ distributorId: distributor?.userId, status: 1 });
    }
  }, [distributor]);

  useEffect(() => {
    if (selectedAgent && selectedAgent?.userId) {
      setValue("platform", +selectedAgent?.platform);
    }
  }, [selectedAgent]);

  const GAME_LIST = useMemo(() => {
    if (selectedAgent && selectedAgent?.gameList) {
      return gameListMapper(selectedAgent?.gameList);
    } else if (distributor && distributor?.gameList) {
      return gameListMapper(distributor?.gameList);
    } else if (superDistributor && superDistributor?.gameList) {
      return gameListMapper(superDistributor?.gameList);
    } else {
      return [];
    }
  }, [superDistributor, distributor, selectedAgent]);

  const onlyForMobilePlayOptionsNew = useMemo(() => {
    if (selectedAgent && selectedAgent?.platform !== null) {
      if (selectedAgent?.platform === 2) {
        return onlyForMobilePlayOptions;
      }
      return onlyForMobilePlayOptions.filter(
        (item) => item.value === selectedAgent?.platform
      );
    } else if (distributor && distributor?.platform !== null) {
      if (distributor?.platform === 2) {
        return onlyForMobilePlayOptions;
      }
      return onlyForMobilePlayOptions.filter(
        (item) => item.value === distributor?.platform
      );
    } else if (superDistributor && superDistributor?.platform !== null) {
      if (superDistributor?.platform === 2) {
        return onlyForMobilePlayOptions;
      }
      return onlyForMobilePlayOptions.filter(
        (item) => item.value === superDistributor?.platform
      );
    } else {
      return onlyForMobilePlayOptions;
    }
  }, [distributor, superDistributor, selectedAgent]);

  // Handlers
  const onChangeHandler = (rank) => {
    rolesRankOrders
      .filter((item) => item.rank > rank)
      ?.forEach(({ role }) => setValue(role, {}));
  };

  let cancelToken;
  const onChangeUsername = async (value) => {
    if (String(value).length === 0) {
      clearErrors("usernameExists");
      return;
    }
    if (cancelToken) {
      cancelToken.cancel("Operation cancelled");
    }
    cancelToken = axios.CancelToken.source();
    const params = {
      userName: value,
    };
    try {
      const result = await axios.get(
        `${HOST_API}${apiRouter.IS_USER_NAME_AVAILABLE}`,
        {
          headers: {
            "Content-Type": "application/json",
          },
          params,
          cancelToken: cancelToken.token,
        }
      );
      if (result?.data) {
        clearErrors("usernameExists");
        return;
      } else {
        return setError("usernameExists", {
          message: "User already exists",
        });
      }
    } catch (error) {
      clearErrors("usernameExists");
    }
  };

  const debounceSearchOnChange = useCallback(
    debounce(onChangeUsername, 100),
    []
  );

  const onSubmit = async (formData) => {
    setIsSubmitted(true);
    const {
      gameList: gameListArray,
      password,
      platform,
      repeatPassword,
      userName,
      agent,
    } = formData;

    const gameList = gameListArray
      ?.filter(({ id }) => id !== UNIVERSAL_ID)
      ?.map((item) => +item.id);
    const bodyData = {
      gameList,
      menuIds: [],
      password,
      platform: +platform,
      repeatPassword,
      roleMask: 1,
      userName,
      operatorId: [rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
        user?.roleMask?.roleId
      )
        ? operator?.id || operator?.userId
        : [rolePermissions.SUPER_DISTRIBUTOR].includes(user?.roleMask?.roleId)
        ? superDistributor?.operatorId || superDistributor?.operator?.id
        : distributor?.operatorId ||
          distributor?.operator?.id ||
          agent?.operatorId ||
          agent?.operator?.id,
      superDistributorId: [rolePermissions.SUPER_DISTRIBUTOR].includes(
        user?.roleMask?.roleId
      )
        ? user?.id
        : agent?.superDistributorId || agent?.superDistributor?.id,
      distributorId: [rolePermissions.DISTRIBUTOR].includes(
        user?.roleMask?.roleId
      )
        ? user?.id
        : agent?.distributorId || agent?.distributor?.id,
      agentId: [rolePermissions.AGENT].includes(user?.roleMask?.roleId)
        ? user?.id
        : agent?.userId,
    };
    try {
      const res = await axiosPost(apiRouter.CREATE_AFFILIATE, bodyData);
      const { data, status } = res;
      if (status) {
        toaster(data?.code || `Player added successfully`, "success");
        reset({ ...initialValues, repeatPassword: "" });
      } else {
        toaster(data?.message || "Something went wrong", "error");
      }
      setIsSubmitted(false);
    } catch (error) {
      reset({ ...initialValues, repeatPassword: "" });
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  const onChangeAllHandler = (e, selected) => {
    const {
      target: { value },
    } = e;

    if (GAME_LIST && GAME_LIST.length > 0) {
      const isAllExist = GAME_LIST.every(({ id }) =>
        selected.some((item) => item.id === id)
      );
      if (+value === UNIVERSAL_ID) {
        if (selectedGameList.some((item) => item.id === UNIVERSAL_ID)) {
          setValue("gameList", []);
        } else {
          setValue("gameList", [
            { gameName: "Select All", id: UNIVERSAL_ID },
            ...GAME_LIST,
          ]);
        }
      } else if (selected.length === 0) {
        setValue("gameList", []);
      } else if (isAllExist) {
        setValue("gameList", [
          { gameName: "Select All", id: UNIVERSAL_ID },
          ...selected,
        ]);
      } else if (!isAllExist) {
        setValue(
          "gameList",
          selected.filter((item) => item.id !== UNIVERSAL_ID)
        );
      }
    }
  };

  const onRemoveGame = (id) => {
    if (!id) return;
    if (id === UNIVERSAL_ID) {
      setValue("gameList", []);
    } else
      setValue(
        "gameList",
        selectedGameList
          .filter((item) => item.id !== id)
          .filter((item) => item.id !== UNIVERSAL_ID)
      );
  };

  return (
    <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={2} mt={1}>
        {!!errors?.afterSubmit && (
          <Grid item xs={12}>
            <Alert severity="error">{errors.afterSubmit.message}</Alert>
          </Grid>
        )}
        {!!errors?.usernameExists && (
          <Grid item xs={12}>
            <Alert severity="error">{errors.usernameExists.message}</Alert>
          </Grid>
        )}
        {[rolePermissions.ADMIN].includes(user?.roleMask?.roleId) ? (
          <Grid item xs={12} md={6}>
            <RHFAutoComplete
              name="operator"
              label="Operator"
              getOptionLabel={(option) => option?.userName || ""}
              options={operators || []}
              multiple={false}
              size="small"
              defaultValue={[]}
              isDisabled={isLoggedInUserOperator}
              rank={rolePermissions.OPERATOR}
              onChangeHandler={onChangeHandler}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
              )}
            />
          </Grid>
        ) : (
          ""
        )}
        {[rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
          user?.roleMask?.roleId
        ) ? (
          <Grid item xs={12} md={6}>
            <RHFAutoComplete
              name="superDistributor"
              label="Super Distributor Id"
              getOptionLabel={(option) => option?.userName || ""}
              options={superDistributors ? superDistributors : []}
              multiple={false}
              size="small"
              defaultValue={[]}
              rank={rolePermissions.SUPER_DISTRIBUTOR}
              onChangeHandler={onChangeHandler}
              isLoading={isSuperDisLoading}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
              )}
            />
          </Grid>
        ) : (
          ""
        )}
        {[
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
        ].includes(user?.roleMask?.roleId) ? (
          <Grid item xs={12} md={6}>
            <RHFAutoComplete
              name="distributor"
              label="Distributor"
              getOptionLabel={(option) => option?.userName || ""}
              options={distributors ? distributors : []}
              multiple={false}
              size="small"
              defaultValue={[]}
              rank={rolePermissions.DISTRIBUTOR}
              onChangeHandler={onChangeHandler}
              isLoading={isDistributorsLoading}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
              )}
            />
          </Grid>
        ) : (
          ""
        )}
        {[
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
          rolePermissions.DISTRIBUTOR,
        ].includes(user?.roleMask?.roleId) ? (
          <Grid item xs={12} md={6}>
            <RHFAutoComplete
              name="agent"
              label="Agent"
              getOptionLabel={(option) => option?.userName || ""}
              options={agents ? agents : []}
              multiple={false}
              size="small"
              defaultValue={[]}
              isLoading={isAgentsLoading}
              isOptionEqualToValue={(option, value) =>
                option.value === value.value
              }
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
              )}
            />
          </Grid>
        ) : (
          ""
        )}

        <Grid item xs={12} md={6}>
          <RHFTextField
            name="userName"
            label="Username"
            placeholder=""
            size="small"
            onChangeHandler={debounceSearchOnChange}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <RHFTextField
            name="password"
            label="Password"
            placeholder=""
            size="small"
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <RHFTextField
            name="repeatPassword"
            label="Repeat Password"
            placeholder=""
            size="small"
          />
        </Grid>
        {onlyForMobilePlayOptionsNew &&
        onlyForMobilePlayOptionsNew.length > 0 ? (
          <Grid item xs={12}>
            <RHFRadioGroup
              label="Platform"
              name="platform"
              options={onlyForMobilePlayOptionsNew}
              size="small"
              isTypeCase
            />
          </Grid>
        ) : null}
        {selectedAgent?.userId ? (
          <>
            <Grid item xs={12} md={6}>
              <RHFAutoComplete
                name="gameList"
                label="Game list"
                getOptionLabel={(option) => option?.gameName || ""}
                options={
                  [
                    ...(GAME_LIST && GAME_LIST.length > 0
                      ? [{ gameName: "Select All", id: UNIVERSAL_ID }]
                      : []),
                    ...(GAME_LIST && GAME_LIST.length > 0 ? GAME_LIST : []),
                  ] || []
                }
                multiple={true}
                size="small"
                defaultValue={[]}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                renderOption={(props, option) => (
                  <ListItem {...props}>
                    <Checkbox
                      icon={<CheckBoxOutlineBlank fontSize="small" />}
                      checkedIcon={<CheckBox fontSize="small" />}
                      checked={selectedGameList.some(
                        ({ id }) => id === option?.id
                      )}
                      value={option.id}
                    />
                    {option?.gameName}
                  </ListItem>
                )}
                isOverride
                onChangeAllHandler={onChangeAllHandler}
                renderTags={(value, getTagsProps) => {
                  if (value?.some(({ id }) => id === UNIVERSAL_ID)) {
                    return (
                      <Stack spacing={1} direction="row" flexWrap={"wrap"}>
                        <Chip
                          {...getTagsProps[UNIVERSAL_ID]}
                          label="All Selected"
                          onDelete={() => onRemoveGame(UNIVERSAL_ID)}
                        />
                      </Stack>
                    );
                  } else if (value?.length > 1) {
                    const firstItems = value
                      .slice(0, 1)
                      .map((item) => item.gameName);
                    const remainingCount = value.length - 1;
                    return (
                      <Typography variant="body2">
                        {`${firstItems.join(", ")} + ${remainingCount} more`}
                      </Typography>
                    );
                  } else {
                    return (
                      <Stack spacing={1} direction="row" flexWrap={"wrap"}>
                        {value?.map((item, index) => (
                          <Chip
                            {...getTagsProps[index]}
                            label={item.gameName}
                            onDelete={() => onRemoveGame(item.id)}
                          />
                        ))}
                      </Stack>
                    );
                  }
                }}
              />
            </Grid>
          </>
        ) : null}
        {onlyForMobilePlayOptionsNew &&
        onlyForMobilePlayOptionsNew.length > 0 ? null : (
          <Grid item xs={12} md={6} />
        )}
        <Grid item xs={4} md={6}>
          <Stack spacing={1} direction="row">
            <LoadingButton
              variant="contained"
              size="small"
              fullWidth
              type="submit"
              loading={
                isDistributorsLoading || isAgentsLoading || isSuperDisLoading
              }
              disabled={isSubmitted}
            >
              Add Player
            </LoadingButton>
          </Stack>
        </Grid>
      </Grid>
    </FormProvider>
  );
};

export default CreatePlayerForm;
