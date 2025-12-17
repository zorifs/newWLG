import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import {
  Grid,
  IconButton,
  InputAdornment,
  ListItem,
  Stack,
} from "@mui/material";
import React, { useEffect, useState } from "react";

import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import * as yup from "yup";
import {
  FormProvider,
  RHFRadioGroup,
  RHFTextField,
} from "../../../components/hook-form";
import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import Iconify from "../../../components/Iconify";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useToaster from "../../../hooks/useToaster";
import { PATH_AUTH } from "../../../routes/paths";
import { axiosPost } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { getPartnerTypesByUser } from "../../../utils/helper";

const changePasswordFormSchema = yup
  .object({
    roleMask: yup.string().required("Partner type is required"),
    affiliateUser: yup
      .object({
        userName: yup.string().required("Partner is required"),
      })
      .required("Partner is required")
      .nullable(),
    newPassword: yup
      .string()
      .trim("Enter valid new password")
      .min(5, "Password is too short - should be at least 5 characters")
      .max(16, "Password is too long - should be at most 16 characters")
      .required("New password is required"),
    repeatPassword: yup
      .string()
      .trim("Enter valid repeat password")
      .required("Repeat password is required")
      .min(5, "Password is too short - should be at least 5 characters")
      .max(16, "Password is too long - should be at most 16 characters")
      .oneOf(
        [yup.ref("newPassword"), null],
        "Repeat password must be same as new password"
      ),
  })
  .required()
  .strict();

const ChangePasswordForm = () => {
  // States
  const [showPassword, setShowPassword] = useState(false);
  const [repeatPassword, setRepeatPassword] = useState(false);

  // Hooks
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [users, isUserLoading, fetchUsersFromRoleId] = useMetaData(
    apiRouter.GET_USER_LIST_BY_ROLE_ID,
    {},
    true,
    true,
    true
  );
  const { toaster } = useToaster();

  // Hook form config

  const initialValues = {
    affiliateUser: {},
    adjustmentType: "",
    newPassword: "",
    repeatPassword: "",
  };
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(changePasswordFormSchema),
  });
  const {
    handleSubmit,
    formState: { isSubmitting },
    reset,
    watch,
    setValue,
  } = methods;

  const roleId = watch("roleMask");

  useEffect(() => {
    if (roleId !== "0") {
      if (roleId) {
        fetchUsersFromRoleId({ roleId: +roleId, userId: user?.id });
        setValue("affiliateUser", {});
      }
    } else {
      setValue("affiliateUser", user);
    }
  }, [roleId]);

  const handleLogout = async () => {
    try {
      const sid = localStorage.getItem("accessToken");
      const response = await axiosPost(apiRouter.LOG_OUT, { sid });
      const { status } = response;
      if (status) {
        await logout();
        navigate(PATH_AUTH.login, { replace: true });
      } else {
        return toaster("Something went wrong", "error");
      }
    } catch (error) {
      toaster("Unable to logout!", "error");
    }
  };

  const onSubmit = async (formData) => {
    const {
      newPassword,
      repeatPassword,
      affiliateUser: { id },
    } = formData;

    const bodyData = {
      newPwd: newPassword,
      repeatPwd: repeatPassword,
      userId: id,
    };
    try {
      const res = await axiosPost(apiRouter.CHANGE_PASSWORD, bodyData);
      const { data, status } = res;
      if (status) {
        toaster(data?.code || `Points adjust successfully`, "success");
        if (roleId === "0") {
          handleLogout();
        }
        reset();
      } else {
        toaster(data?.code || "Something went wrong", "error");
      }
    } catch (error) {
      reset();
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  return (
    <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={2}>
        <Grid item xs={0} md={2} />
        <Grid item xs={12} md={10}>
          <RHFRadioGroup
            label="Partner Type"
            name="roleMask"
            options={getPartnerTypesByUser(user, true)}
            size="small"
          />
        </Grid>
        <Grid item xs={12} md={2}></Grid>
        <Grid item xs={12} md={6}>
          <Grid item xs={12}>
            <RHFAutoComplete
              name="affiliateUser"
              label="Partner"
              getOptionLabel={(option) => option?.userName || ""}
              options={users ? users : []}
              multiple={false}
              size="small"
              defaultValue={[]}
              isDisabled={roleId === "0"}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
              )}
              autoComplete="new-username"
            />
          </Grid>
        </Grid>
        <Grid item xs={12} md={4}></Grid>
        <Grid item xs={12} md={2}></Grid>
        <Grid item xs={12} md={6} lg={6}>
          <RHFTextField
            name="newPassword"
            label="New Password"
            size="small"
            type={showPassword ? "text" : "password"}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                  >
                    <Iconify
                      icon={showPassword ? "eva:eye-fill" : "eva:eye-off-fill"}
                    />
                  </IconButton>
                </InputAdornment>
              ),
            }}
            autoComplete="new-password"
          />
        </Grid>
        <Grid item xs={12} md={4}></Grid>
        <Grid item xs={12} md={2}></Grid>
        <Grid item xs={12} md={6} lg={6}>
          <RHFTextField
            name="repeatPassword"
            label="(Repeat) Password"
            type={repeatPassword ? "text" : "password"}
            size="small"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setRepeatPassword(!repeatPassword)}
                    edge="end"
                  >
                    <Iconify
                      icon={
                        repeatPassword ? "eva:eye-fill" : "eva:eye-off-fill"
                      }
                    />
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </Grid>
        <Grid item xs={12} md={4}></Grid>
        <Grid item xs={12} md={3}></Grid>
        <Grid item xs={12} md={4}>
          <Stack spacing={1} direction="row">
            <LoadingButton
              variant="contained"
              size="small"
              fullWidth
              type="submit"
              loading={isSubmitting || isUserLoading}
            >
              Submit
            </LoadingButton>
          </Stack>
        </Grid>
      </Grid>
    </FormProvider>
  );
};

export default ChangePasswordForm;
