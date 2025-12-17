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
import useMetaData from "../../../hooks/useMetaData";
import useToaster from "../../../hooks/useToaster";
import { axiosPost, axiosPut } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { convertData } from "../../../utils/helper";

const AddSuperDistributorForm = ({
  isLoading = false,
  user,
  addSuperDistributor,
  open,
  onClose,
  editUser = null,
  isEdit = false,
  operators = [],
  GAME_LIST = [],
  isLoggedInUserOperator = false,
}) => {
  // States
  const [userRoles, setUserRoles] = useState([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  // Hooks
  const { toaster } = useToaster();
  const [roleMenus, isMenuLoading, fetchRoleBasedMenus] = useMetaData(
    apiRouter.GET_ROLE_MENUS,
    {},
    true,
    true,
    true
  );
  const UNIVERSAL_ID = 9999999999;

  const addSuperDistributorFormSchema = yup
    .object({
      operator: yup
        .object({ userName: yup.string().required("Operator Id is required") })
        .required("Operator Id is required"),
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
              .min(
                5,
                "Repeat password is too short - should be at least 5 characters"
              )
              .max(
                16,
                "Repeat password is too long - should be at most 16 characters"
              )
              .oneOf(
                [yup.ref("password")],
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
        .min(1, "Games payout type one is required"),
    })
    .required()
    .strict();

  const initialValues = useMemo(() => {
    let updatedGameList = editUser?.gameList
      ? Object.keys(editUser?.gameList).map((key) => ({
          gameName: editUser?.gameList[key],
          id: +key,
        }))
      : [];

    return {
      operator: isLoggedInUserOperator
        ? user
        : editUser
        ? operators?.find((item) => item?.userId === editUser?.operatorId) || {
            userId: editUser?.operatorId,
            userName: editUser?.operatorName,
          }
        : {},
      userName: editUser?.userName || "",
      marginOn:
        editUser && editUser?.marginOn !== null
          ? editUser?.marginOn?.toString()
          : "",
      platform:
        editUser && editUser?.platform !== null ? editUser?.platform : 2,
      margin: editUser?.margin !== null ? editUser?.margin?.toString() : "",
      // maxDownline: editUser?.maxDownline?.toString() || "",
      gameList: updatedGameList,
    };
  }, [user, editUser, isLoggedInUserOperator]);

  useEffect(() => {
    if (isEdit && editUser) {
      reset({ ...initialValues });
    } else {
      reset({ ...initialValues });
    }
  }, [isEdit, editUser, initialValues]);

  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(addSuperDistributorFormSchema),
  });
  const {
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
    watch,
    setValue,
  } = methods;

  const selectedGameList = watch("gameList");
  const operator = watch("operator");
  const marginOn = watch("marginOn");

  useEffect(() => {
    if (operator && operator?.userId) {
      fetchRoleBasedMenus({ parentId: operator?.userId, roleId: 4 });
    }
  }, [operator]);

  const gameListOptions = useMemo(() => {
    if (operator && operator?.gameList) {
      return GAME_LIST;
    } else {
      return [];
    }
  }, [operator, GAME_LIST]);

  useEffect(() => {
    if (!isMenuLoading && roleMenus && roleMenus?.length > 0) {
      setUserRoles(convertData(roleMenus));
    }
  }, [roleMenus, isMenuLoading]);

  const maxMargin = useMemo(() => {
    if (marginOn !== null || marginOn !== undefined) {
      switch (marginOn) {
        case "0":
          return 2.5;
        case "1":
          return 70;
        default:
          return 2.5;
      }
    } else {
      return 2.5;
    }
  }, [marginOn]);

  const onChangeHandler = (rank) => {
    rolesRankOrders
      .filter((item) => item.rank > rank)
      ?.forEach(({ role }) => setValue(role, {}));
  };

  const onSubmit = async (formData) => {
    setIsSubmitted(true);
    const {
      gameList: gameListArray,
      margin,
      marginOn,
      operator,
      password,
      platform,
      repeatPassword,
      userName,
      // maxDownline,
    } = formData;

    const gameList = gameListArray
      ?.filter(({ id }) => id !== UNIVERSAL_ID)
      ?.map((item) => +item.id);

    const bodyData = {
      gameList,
      margin: parseFloat(margin),
      marginOn: parseInt(marginOn),
      menuIds: roleMenus?.map(({ id }) => id),
      operatorId: operator?.id || operator?.userId,
      password,
      platform: parseInt(platform),
      repeatPassword,
      roleMask: 4,
      userName,
      // maxDownline: +maxDownline,
    };

    if (isEdit) {
      bodyData.userId = editUser?.userId;
    }

    try {
      const res = isEdit
        ? await axiosPut(apiRouter.UPDATE_AFFILIATE, bodyData)
        : await axiosPost(apiRouter.CREATE_AFFILIATE, bodyData);
      const { status, message } = res;
      if (status) {
        toaster(
          message ||
            `Super Distributor ${isEdit ? "updated" : "added"} successfully`,
          "success"
        );
        await addSuperDistributor(true);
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

  // Return
  // if (isLoading) return <Loader />;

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

  return (
    <DialogAnimate open={open} onClose={handleClose} maxWidth="md">
      <DialogHeader onClose={handleClose} color="primary" sx={{ textAlign: "center", backgroundColor: "primary.lighter" }}>
        {isEdit ? "Update" : "Add"} Super Distributor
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
                  isDisabled={isLoggedInUserOperator || isEdit}
                  onChangeHandler={onChangeHandler}
                  rank={rolePermissions.OPERATOR}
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
                placeholder=""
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
                InputProps={{ inputProps: { min: 1, max: 99 } }}
              />
            </Grid> */}

            <Grid item xs={12}>
              <RHFRadioGroup
                label="Platform"
                name="platform"
                options={onlyForMobilePlayOptions}
                size="small"
                isTypeCase
              />
            </Grid>
            <Grid item xs={12}>
              <RHFRadioGroup
                label="Margin On"
                name="marginOn"
                options={marginOnOptions}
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
                  inputProps: { min: 0.01, max: maxMargin, step: "0.01" },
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
            disabled={isLoading}
          >
            Cancel
          </Button>
          <LoadingButton
            variant="contained"
            type="submit"
            loading={isLoading || isMenuLoading}
            disabled={isSubmitted}
          >
            {isEdit ? "Update" : "Add New"}
          </LoadingButton>
        </DialogActions>
      </FormProvider>
    </DialogAnimate>
  );
};

export default AddSuperDistributorForm;
