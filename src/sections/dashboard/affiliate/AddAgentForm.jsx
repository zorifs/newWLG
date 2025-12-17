import { yupResolver } from "@hookform/resolvers/yup";
import { CheckBox, CheckBoxOutlineBlank } from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import {
  Alert,
  Button,
  Checkbox,
  Chip,
  DialogActions,
  DialogContent,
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
import DialogAnimate from "../../../components/animate/DialogAnimate";
import DialogHeader from "../../../components/dialog/DialogHeader";
import {
  FormProvider,
  RHFRadioGroup,
  RHFTextField,
} from "../../../components/hook-form";

import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import { HOST_API } from "../../../config";
import {
  marginOnOptions,
  onlyForMobilePlayOptions,
  rolePermissions,
  rolesRankOrders,
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useToaster from "../../../hooks/useToaster";
import { axiosPost, axiosPut } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { convertData, gameListMapper } from "../../../utils/helper";

const AddAgentForm = ({
  addAgent,
  open,
  onClose,
  editUser = "",
  isEdit = false,
  operators = [],
  isLoggedInUserOperator = false,
  isLoggedInUserSuperDis = false,
  isLoggedInUserDis = false,
}) => {
  // States
  const [checkedIds, setCheckedIds] = useState([]);
  const [userRoles, setUserRoles] = useState([]);
  const { toaster } = useToaster();
  const { user } = useAuth();
  const [isSubmitted, setIsSubmitted] = useState(false);
  // Hooks
  const [roleMenus, isMenuLoading, fetchRoleBasedMenus] = useMetaData(
    apiRouter.GET_ROLE_MENUS,
    {},
    true,
    true,
    true
  );

  const [superDistributors, isSuperDisLoading, fetchSuperDistributors] =
    useMetaData(apiRouter.GET_SUPER_DISTRIBUTORS, {}, true, false, false, true);

  const [distributors, isDistributorsLoading, fetchDistributors] = useMetaData(
    apiRouter.GET_DISTRIBUTORS,
    {},
    true,
    false,
    true
  );

  // Form Config
  const agentFormSchema = yup
    .object({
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
      ...(!isEdit
        ? {
            password: yup
              .string()
              .trim("Enter valid new password")
              .required("New password is required")
              .min(5, "Password is too short - should be at least 5 characters")
              .max(
                16,
                "Password is too long - should be at most 16 characters"
              ),
            repeatPassword: yup
              .string()
              .trim("Enter valid repeat password")
              .required("Repeat password is required")
              .min(5, "Password is too short - should be at least 5 characters")
              .max(16, "Password is too long - should be at most 16 characters")

              .oneOf(
                [yup.ref("password"), null],
                "Repeat password must be same as new password"
              ),
          }
        : {}),
      marginOn: yup.string().required("Margin On required"),
      platform: yup.number().required("Platform is required"),
      margin: yup
        .string()
        .trim("Enter valid margin")
        .test("no-leading-zero", "Enter valid margin", (value) => {
          return !/^0\d+$/.test(value);
        })
        .required("Margin is required"),
      // maxDownline: yup
      //   .string()
      //   .trim("Enter valid max downline")
      //   .test("no-leading-zero", "Enter valid max downline", (value) => {
      //     return !/^0\d+$/.test(value);
      //   })
      //   .required("Max Downline is required"),
      gameList: yup
        .array(yup.object({ value: yup.number(), label: yup.string() }))
        .nullable()
        .min(1, "Games is required"),
    })
    .required()
    .strict();

  const initialValues = useMemo(
    () => ({
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId)
        ? {
            operator: isLoggedInUserOperator
              ? user
              : editUser?.operatorId
              ? {
                  userId: editUser?.operatorId,
                  userName: editUser?.operatorName,
                }
              : {},
          }
        : {}),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId)
        ? {
            superDistributor: isLoggedInUserSuperDis
              ? user
              : editUser?.superDistributorId
              ? superDistributors?.find(
                  (item) => item.userId === editUser?.superDistributorId
                ) || {
                  userId: editUser?.superDistributorId,
                  userName: editUser?.superDistributorName,
                }
              : {},
          }
        : {}),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId)
        ? {
            distributor: isLoggedInUserDis
              ? user
              : editUser?.parent
              ? editUser?.parent
              : editUser?.distributorId
              ? distributors?.find(
                  (item) => item.userId === editUser?.distributorId
                ) || {
                  userId: editUser?.distributorId,
                  userName: editUser?.distributorName,
                }
              : {},
          }
        : {}),
      userName: editUser?.userName || "",
      marginOn:
        editUser?.marginOn !== null ? editUser?.marginOn?.toString() : "",
      platform:
        editUser && editUser?.platform !== null ? editUser?.platform : 2,
      margin: editUser?.margin !== null ? editUser?.margin?.toString() : "",
      // maxDownline: editUser?.maxDownline
      //   ? editUser?.maxDownline?.toString()
      //   : "",
      gameList: editUser?.gameList
        ? Object.keys(editUser?.gameList).map((key) => ({
            gameName: editUser?.gameList[key],
            id: +key,
          }))
        : [],
    }),
    [
      user,
      isLoggedInUserSuperDis,
      isEdit,
      editUser,
      superDistributors,
      isLoggedInUserOperator,
    ]
  );

  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(agentFormSchema),
  });

  const {
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors },
    clearErrors,
    setValue,
  } = methods;

  const operator = watch("operator");
  const superDistributor = watch("superDistributor");
  const distributor = watch("distributor");
  const selectedGameList = watch("gameList");
  const selectedGameList1 = watch("gameList1");
  const UNIVERSAL_ID = 9999999999;

  useEffect(() => {
    if (isEdit && editUser) {
      reset({ ...initialValues });
    } else {
      reset({ ...initialValues });
    }
  }, [isEdit, editUser]);

  useEffect(() => {
    if (operator && (operator?.id || operator?.userId)) {
      fetchSuperDistributors({
        operatorId: operator?.id || operator?.userId,
        status: 1,
      });
    }
  }, [operator]);

  const MAX_MARGIN = distributor?.margin
    ? distributor?.margin
    : superDistributor?.margin
    ? superDistributor?.margin
    : 0;

  const marginOnOptionsNew = useMemo(() => {
    if (
      distributor &&
      distributor?.marginOn !== null &&
      distributor?.marginOn !== undefined
    ) {
      return marginOnOptions.filter(
        (item) => item.value === distributor?.marginOn
      );
    } else if (
      superDistributor &&
      superDistributor?.marginOn !== null &&
      superDistributor?.marginOn !== undefined
    ) {
      return marginOnOptions.filter(
        (item) => item.value === superDistributor?.marginOn
      );
    } else if (editUser && editUser?.marginOn !== null) {
      return marginOnOptions.filter(
        (item) => item.value === editUser?.marginOn
      );
    } else {
      return marginOnOptions;
    }
  }, [superDistributor, distributor, editUser]);

  const onlyForMobilePlayOptionsNew = useMemo(() => {
    if (
      distributor &&
      distributor?.platform !== null &&
      distributor?.platform !== undefined
    ) {
      if (distributor?.platform === 2) {
        return onlyForMobilePlayOptions;
      }
      setValue("platform", +distributor?.platform);
      return onlyForMobilePlayOptions.filter(
        (item) => item.value === distributor?.platform
      );
    } else if (
      superDistributor &&
      superDistributor?.platform !== null &&
      superDistributor?.platform !== undefined
    ) {
      if (superDistributor?.platform === 2) {
        return onlyForMobilePlayOptions;
      }
      setValue("platform", +superDistributor?.platform);
      return onlyForMobilePlayOptions.filter(
        (item) => item.value === superDistributor?.platform
      );
    } else if (editUser && editUser?.platform !== null) {
      if (editUser?.platform === 2) {
        return onlyForMobilePlayOptions;
      }
      setValue("platform", +editUser?.platform);
      return onlyForMobilePlayOptions.filter(
        (item) => item.value === editUser?.platform
      );
    } else {
      return onlyForMobilePlayOptions;
    }
  }, [distributor, superDistributor, editUser]);

  const gameListOptions = useMemo(() => {
    if (distributor && distributor?.gameList) {
      return gameListMapper(distributor?.gameList);
    } else {
      return [];
    }
  }, [distributor]);

  const gameListOptions1 = useMemo(() => {
    if (distributor && distributor?.gameList1) {
      return gameListMapper(distributor?.gameList1);
    } else {
      return [];
    }
  }, [distributor]);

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
      fetchRoleBasedMenus({ parentId: distributor?.userId, roleId: 6 });
    }
  }, [distributor]);

  useEffect(() => {
    if (marginOnOptionsNew && marginOnOptionsNew?.length > 0) {
      if (superDistributor && superDistributor?.marginOn !== null) {
        setValue("marginOn", superDistributor?.marginOn?.toString());
      }
      if (distributor && distributor?.marginOn !== null) {
        setValue("marginOn", distributor?.marginOn?.toString());
      }
    }
  }, [marginOnOptionsNew, distributor, superDistributor]);

  useEffect(() => {
    if (!isMenuLoading && roleMenus && roleMenus.length > 0) {
      setUserRoles(convertData(roleMenus));
    }
  }, [roleMenus, isMenuLoading]);

  const onChangeHandler = (rank) => {
    rolesRankOrders
      .filter((item) => item.rank > rank)
      ?.forEach(({ role }) => setValue(role, {}));
  };

  const onChangeAllHandler = (e, selected) => {
    const {
      target: { value },
    } = e;

    if (gameListOptions && gameListOptions.length > 0) {
      const isAllExist = gameListOptions.every(({ id }) =>
        selected.some((item) => item.id === id)
      );
      if (+value === UNIVERSAL_ID) {
        if (selectedGameList.some((item) => item.id === UNIVERSAL_ID)) {
          setValue("gameList", []);
        } else {
          setValue("gameList", [
            { gameName: "Select All", id: UNIVERSAL_ID },
            ...gameListOptions,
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

  // Handlers
  const onSubmit = async (formData) => {
    setIsSubmitted(true);
    const {
      gameList: gameListArray,
      margin,
      marginOn,
      distributor,
      superDistributor,
      password,
      platform,
      repeatPassword,
      userName,
      // maxDownline,
      operator,
    } = formData;

    const gameList = gameListArray
      ?.filter(({ id }) => id !== UNIVERSAL_ID)
      ?.map((item) => +item.id);

    const bodyData = {
      gameList,
      margin: +margin,
      marginOn: +marginOn,
      menuIds: roleMenus?.map(({ id }) => id),
      operatorId: [rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
        user?.roleMask?.roleId
      )
        ? operator?.id || operator?.userId
        : [rolePermissions.SUPER_DISTRIBUTOR].includes(user?.roleMask?.roleId)
        ? superDistributor?.operatorId || superDistributor?.operator?.id
        : distributor?.operatorId || distributor?.operator?.id,
      password,
      platform: +platform,
      repeatPassword,
      roleMask: rolePermissions.AGENT,
      userName,
      superDistributorId: [
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
      ].includes(user?.roleMask?.roleId)
        ? superDistributor?.id || superDistributor?.userId
        : [rolePermissions.SUPER_DISTRIBUTOR].includes(user?.roleMask?.roleId)
        ? user?.id
        : distributor?.superDistributorId || distributor?.superDistributor?.id,
      distributorId: [rolePermissions.DISTRIBUTOR].includes(
        user?.roleMask?.roleId
      )
        ? user?.id
        : distributor?.userId,
      // maxDownline: +maxDownline,
    };

    if (isEdit) {
      bodyData.userId = editUser?.userId;
    }

    try {
      const res = isEdit
        ? await axiosPut(apiRouter.UPDATE_AFFILIATE, bodyData)
        : await axiosPost(apiRouter.CREATE_AFFILIATE, bodyData);
      const { message, status } = res;
      if (status) {
        toaster(
          message || `Agent ${isEdit ? "updated" : "added"} successfully`,
          "success"
        );
        await addAgent(
          [rolePermissions.DISTRIBUTOR].includes(user?.roleMask?.roleId)
            ? user?.id
            : distributor?.userId
        );
        await handleClose();
      } else {
        toaster(message || "Something went wrong", "error");
      }
      setIsSubmitted(false);
    } catch (error) {
      reset();
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  const handleClose = () => {
    reset();
    setCheckedIds([]);
    setUserRoles([]);
    onClose();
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

  return (
    <DialogAnimate open={open} onClose={handleClose} maxWidth="md">
      <DialogHeader onClose={handleClose} color="primary" sx={{ textAlign: "center", backgroundColor: "primary.lighter" }}>
        {isEdit ? "Update " : "Add "} Agent
      </DialogHeader>
      <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
        <DialogContent dividers sx={{ py: 1 }}>
          <Grid container spacing={2}>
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
              <Grid item xs={12}>
                <RHFAutoComplete
                  name="operator"
                  label="Operator"
                  getOptionLabel={(option) => option?.userName || ""}
                  options={operators || []}
                  multiple={false}
                  size="small"
                  defaultValue={[]}
                  rank={rolePermissions.OPERATOR}
                  onChangeHandler={onChangeHandler}
                  isDisabled={isLoggedInUserOperator || isEdit}
                  isOptionEqualToValue={(option, value) =>
                    option.id === value.id
                  }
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
              <Grid item xs={12}>
                <RHFAutoComplete
                  name="superDistributor"
                  label="Super Distributor Id"
                  getOptionLabel={(option) => option?.userName || ""}
                  options={superDistributors || []}
                  multiple={false}
                  size="small"
                  isDisabled={isLoggedInUserSuperDis || isEdit}
                  defaultValue={[]}
                  onChangeHandler={onChangeHandler}
                  rank={rolePermissions.SUPER_DISTRIBUTOR}
                  isOptionEqualToValue={(option, value) =>
                    option.id === value.id
                  }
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
              <Grid item xs={12}>
                <RHFAutoComplete
                  name="distributor"
                  label="Distributor"
                  getOptionLabel={(option) => option?.userName || ""}
                  options={distributors ? distributors : []}
                  multiple={false}
                  size="small"
                  defaultValue={[]}
                  isDisabled={isLoggedInUserDis || isEdit}
                  isOptionEqualToValue={(option, value) =>
                    option.id === value.id
                  }
                  renderOption={(props, option) => (
                    <ListItem {...props}>{option.userName}</ListItem>
                  )}
                />
              </Grid>
            ) : (
              ""
            )}
            <Grid item xs={12}>
              <RHFTextField
                name="userName"
                label="Username"
                placeholder="Username"
                size="small"
                onChangeHandler={debounceSearchOnChange}
                disabled={isEdit}
              />
            </Grid>
            {!isEdit && (
              <>
                <Grid item xs={12}>
                  <RHFTextField
                    name="password"
                    label="New Password"
                    placeholder=""
                    size="small"
                  />
                </Grid>

                <Grid item xs={12}>
                  <RHFTextField
                    name="repeatPassword"
                    label="Repeat Password"
                    placeholder=""
                    size="small"
                  />
                </Grid>
              </>
            )}
            {/* <Grid item xs={12}>
              <RHFTextField
                name="maxDownline"
                label="Max Downline"
                placeholder=""
                size="small"
                type="number"
                InputProps={{ inputProps: { min: 1, max: 999 } }}
              />
            </Grid> */}

            <Grid item xs={12}>
              <RHFRadioGroup
                label="Platform"
                name="platform"
                options={onlyForMobilePlayOptionsNew}
                size="small"
                isTypeCase
              />
            </Grid>
            <Grid item xs={12}>
              <RHFRadioGroup
                label="Margin On"
                name="marginOn"
                options={marginOnOptionsNew}
                size="small"
                isDisabled={isEdit}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <RHFTextField
                type="number"
                name="margin"
                label="Margin"
                placeholder=""
                size="small"
                InputProps={{
                  inputProps: { min: 0.01, max: MAX_MARGIN, step: "0.01" },
                }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <RHFAutoComplete
                name="gameList"
                label="Game list"
                getOptionLabel={(option) => option?.gameName || ""}
                options={
                  [
                    ...(gameListOptions && gameListOptions.length > 0
                      ? [{ gameName: "Select All", id: UNIVERSAL_ID }]
                      : []),
                    ...(gameListOptions && gameListOptions.length > 0
                      ? gameListOptions
                      : []),
                  ] || []
                }
                multiple={true}
                size="small"
                defaultValue={[]}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                renderOption={(props, option) => {
                  return (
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
                  );
                }}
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
          </Grid>
        </DialogContent>

        <DialogActions>
          <Button
            variant="outlined"
            onClick={handleClose}
            color="error"
            disabled={
              isSuperDisLoading || isMenuLoading || isDistributorsLoading
            }
          >
            Cancel
          </Button>
          <LoadingButton
            variant="contained"
            type="submit"
            loading={
              isSuperDisLoading || isMenuLoading || isDistributorsLoading
            }
            disabled={isSubmitted}
          >
            Save
          </LoadingButton>
        </DialogActions>
      </FormProvider>
    </DialogAnimate>
  );
};

export default AddAgentForm;
