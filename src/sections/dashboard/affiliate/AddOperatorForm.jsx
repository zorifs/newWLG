import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import {
  Alert,
  Button,
  DialogActions,
  DialogContent,
  Grid,
} from "@mui/material";
import axios from "axios";
import { debounce } from "lodash";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import DialogAnimate from "../../../components/animate/DialogAnimate";
import DialogHeader from "../../../components/dialog/DialogHeader";
import { FormProvider, RHFTextField } from "../../../components/hook-form";

import { HOST_API } from "../../../config";
import { ROLES_MENUS, rolePermissions } from "../../../constants/metaData";
import useMetaData from "../../../hooks/useMetaData";
import useToaster from "../../../hooks/useToaster";
import { axiosPost, axiosPut } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { convertData } from "../../../utils/helper";

const AddOperatorForm = ({
  isLoading = false,
  user,
  addSuperDistributor,
  open,
  onClose,
  GAME_LIST = [],
  GAME_LIST_B = [],
  editUser = null,
  isEdit = false,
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

  const addOperatorFormSchema = yup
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
      // maxDownline: yup
      //   .string()
      //   .trim("Enter valid max downline")
      //   .test("no-leading-zero", "Enter valid max downline", (value) => {
      //     return !/^0\d+$/.test(value);
      //   })
      //   .required("Max Downline is required"),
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
    let updatedGameList1 = editUser?.gameList1
      ? Object.keys(editUser?.gameList1).map((key) => ({
          gameName: editUser?.gameList1[key],
          id: +key,
        }))
      : [];

    updatedGameList = editUser?.gameList
      ? GAME_LIST?.every((item) =>
          updatedGameList.some(({ id }) => id === item.id)
        )
        ? [{ gameName: "Select All", id: UNIVERSAL_ID }, ...updatedGameList]
        : updatedGameList
      : [];
    updatedGameList1 = editUser?.gameList1
      ? GAME_LIST_B?.every((item) =>
          updatedGameList1.some(({ id }) => id === item.id)
        )
        ? [{ gameName: "Select All", id: UNIVERSAL_ID }, ...updatedGameList1]
        : updatedGameList1
      : [];

    return {
      userName: editUser?.userName || "",
      marginOn:
        editUser && editUser?.marginOn !== null
          ? editUser?.marginOn?.toString()
          : "",
      platform:
        editUser && editUser?.platform !== null ? editUser?.platform : 2,
      margin: editUser?.margin !== null ? editUser?.margin?.toString() : "",
      margin1: editUser?.margin1 !== null ? editUser?.margin1?.toString() : "",
      // maxDownline: editUser?.maxDownline?.toString() || "",
      gameList: updatedGameList,
      gameList1: updatedGameList1,
    };
  }, [user, editUser, isLoggedInUserOperator, GAME_LIST, GAME_LIST_B]);

  useEffect(() => {
    if (isEdit && editUser) {
      reset({ ...initialValues });
    } else {
      reset({ ...initialValues });
    }
  }, [isEdit, editUser, initialValues, GAME_LIST, GAME_LIST_B]);

  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(addOperatorFormSchema),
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

  useEffect(() => {
    fetchRoleBasedMenus({ parentId: null, roleId: 2 });
  }, []);

  useEffect(() => {
    if (!isMenuLoading && roleMenus && roleMenus?.length > 0) {
      setUserRoles(convertData(roleMenus));
    }
  }, [roleMenus, isMenuLoading]);

  const onSubmit = async (formData) => {
    setIsSubmitted(true);
    const {
      password,
      repeatPassword,
      userName,
      // maxDownline
    } = formData;

    const bodyData = {
      menuIds: ROLES_MENUS.OPERATOR,
      password,
      repeatPassword,
      roleMask: rolePermissions.OPERATOR,
      userName,
      // maxDownline: +maxDownline,
      gameList: GAME_LIST?.map(({ id }) => id),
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
          message || `Operator ${isEdit ? "updated" : "added"} successfully`,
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

  return (
    <DialogAnimate open={open} onClose={handleClose} maxWidth="md">
      <DialogHeader onClose={handleClose} color="primary" sx={{textAlign: "center", backgroundColor: "primary.lighter"}}>
        {isEdit ? "Update" : "Add"} Operator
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

            <Grid item xs={12}>
              <RHFTextField
                name="userName"
                label="Username"
                placeholder=""
                size="small"
                onChangeHandler={debounceSearchOnChange}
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

export default AddOperatorForm;
