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
import {
  checkRoleById,
  convertData,
  gameListMapper,
} from "../../../utils/helper";

const AddDistributorForm = ({
  open,
  onClose,
  addDistributor,
  editUser = "",
  isEdit,
  operators = [],
  isLoggedInUserOperator = false,
}) => {
  // States
  const [userRoles, setUserRoles] = useState([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { toaster } = useToaster();
  const { user } = useAuth();
  const isLoggedInUserSuperDis = checkRoleById(
    user,
    rolePermissions.SUPER_DISTRIBUTOR
  );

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

  const addDistributorFormSchema = yup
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
            superDistributor: isLoggedInUserSuperDis
              ? user
              : editUser?.parent
              ? editUser?.parent
              : editUser?.superDistributorId
              ? superDistributors?.find(
                  (item) => item?.userId === editUser?.superDistributorId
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
    resolver: yupResolver(addDistributorFormSchema),
  });
  const {
    handleSubmit,
    reset,
    setError,
    watch,
    clearErrors,
    setValue,
    formState: { errors },
  } = methods;

  const operator = watch("operator");
  const superDistributor = watch("superDistributor");
  const marginOn = watch("marginOn");
  const selectedGameList = watch("gameList");
  const UNIVERSAL_ID = 9999999999;

  // Effects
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

  useEffect(() => {
    if (superDistributor && superDistributor?.userId) {
      fetchRoleBasedMenus({ parentId: superDistributor?.userId, roleId: 5 });
      setValue("platform", +superDistributor?.platform);
    }
  }, [superDistributor]);

  const gameListOptions = useMemo(() => {
    if (superDistributor && superDistributor?.gameList) {
      return gameListMapper(superDistributor?.gameList);
    } else {
      return [];
    }
  }, [superDistributor]);

  const marginOnOptionsNew = useMemo(() => {
    if (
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
  }, [superDistributor, editUser]);

  const onlyForMobilePlayOptionsNew = useMemo(() => {
    if (editUser && editUser?.platform !== null) {
      if (editUser?.platform === 2) {
        return onlyForMobilePlayOptions;
      }
      return onlyForMobilePlayOptions.filter(
        (item) => item.value === editUser?.platform
      );
    } else if (
      superDistributor &&
      superDistributor?.platform !== null &&
      superDistributor?.platform !== undefined
    ) {
      if (superDistributor?.platform === 2) {
        return onlyForMobilePlayOptions;
      }
      return onlyForMobilePlayOptions.filter(
        (item) => item.value === superDistributor?.platform
      );
    } else {
      return onlyForMobilePlayOptions;
    }
  }, [superDistributor]);

  const maxMargin = useMemo(() => {
    let MAX_MARGIN;
    if (superDistributor && superDistributor?.margin !== null) {
      MAX_MARGIN = superDistributor?.margin;
    } else {
      MAX_MARGIN = 70;
    }
    switch (marginOn) {
      case "0":
        return MAX_MARGIN || 2.5;
      case "1":
        return MAX_MARGIN || 70;
      default:
        return 2.5;
    }
  }, [superDistributor, marginOn]);

  useEffect(() => {
    if (marginOnOptionsNew && marginOnOptionsNew?.length > 0) {
      if (superDistributor && superDistributor?.marginOn !== null) {
        setValue("marginOn", superDistributor?.marginOn?.toString());
      }
    }
  }, [marginOnOptionsNew, superDistributor]);

  useEffect(() => {
    if (!isMenuLoading && roleMenus && roleMenus.length > 0) {
      setUserRoles(convertData(roleMenus));
    }
  }, [roleMenus, isMenuLoading]);

  // Handlers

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
      marginOn: parseInt(marginOn),
      menuIds: roleMenus?.map(({ id }) => id),
      operatorId: [rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
        user?.roleMask?.roleId
      )
        ? operator?.id || operator?.userId
        : superDistributor?.operatorId || superDistributor?.operator?.id,
      password,
      platform: +platform,
      repeatPassword,
      roleMask: rolePermissions.DISTRIBUTOR,
      userName,
      superDistributorId: [rolePermissions.SUPER_DISTRIBUTOR].includes(
        user?.roleMask?.roleId
      )
        ? user?.id
        : superDistributor?.userId,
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
            `Distributor ${isEdit ? "updated" : "added"}  successfully`,
          "success"
        );
        await addDistributor(
          [rolePermissions.SUPER_DISTRIBUTOR].includes(user?.roleMask?.roleId)
            ? user?.id
            : superDistributor?.userId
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

  const debounceSearchOnChange = useCallback(
    debounce(onChangeUsername, 100),
    []
  );

  return (
    <DialogAnimate open={open} onClose={handleClose} maxWidth="md">
      <DialogHeader onClose={handleClose} color="primary" sx={{ textAlign: "center", backgroundColor: "primary.lighter" }}>
        {isEdit ? "Update " : "Add "} Distributor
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
                  defaultValue={[]}
                  onChangeHandler={onChangeHandler}
                  rank={rolePermissions.SUPER_DISTRIBUTOR}
                  isDisabled={isLoggedInUserSuperDis || isEdit}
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
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button
            variant="outlined"
            onClick={handleClose}
            color="error"
            disabled={isMenuLoading || isSuperDisLoading}
          >
            Cancel
          </Button>
          <LoadingButton
            variant="contained"
            type="submit"
            loading={isSuperDisLoading || isMenuLoading}
            disabled={isSubmitted}
          >
            Save
          </LoadingButton>
        </DialogActions>
      </FormProvider>
    </DialogAnimate>
  );
};

export default AddDistributorForm;
