// import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import { Grid, ListItem, Stack } from "@mui/material";
import React, { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { useLocation } from "react-router";
// import * as yup from "yup";
import {
  FormProvider,
  RHFRadioGroup,
  RHFTextField,
  // RHFSelect,
} from "../../../components/hook-form";
import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import { playerTreatmentItems, } from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useToaster from "../../../hooks/useToaster";
import { axiosPost } from "../../../services";
import { apiRouter } from "../../../services/apis";
// import { getPartnerTypesByUser } from "../../../utils/helper";

// const SetFlagSchema = yup
//   .object({
//     roleMask: yup.string().required("Partner type is required"),
//       flagType: yup.number().required("Flag type is required"),
//   })
//   .required()
//   .strict();

const SetFlagForm = () => {
  // Hook form config
  const { user } = useAuth();
  const { toaster } = useToaster();
  const location = useLocation();

  const [users, isUserLoading, fetchUsersFromRoleId] = useMetaData(
    apiRouter.GET_USER_LIST_BY_ROLE_ID,
    {},
    true,
    true,
    true
  );

  const initialValues = useMemo(
    () => ({
      flag: 0,
      username: "",
    }),
    [location?.state?.user]
  );
  const methods = useForm({
    defaultValues: initialValues,
    // resolver: yupResolver(SetFlagSchema),
  });

  const { watch } = methods;
  const flag = watch("flagType");

  useEffect(() => {
    fetchUsersFromRoleId({ roleId: 1, userId: user?.id });
  }, []);

  const {
    handleSubmit,
    formState: { isSubmitting },
    // reset,
  } = methods;

  const onSubmit = async (formData) => {
    const { player } = formData;
    const bodyData = {
      flag: +flag,
      username: player.userName||player,
    };

    try {
      const res = await axiosPost(apiRouter.SET_FLAG, bodyData);
      const { data, status } = res;
      if (status && data) {
        toaster(`${flag === "0" ? "Unflag" : flag === "1" ? "Flag" : "Vflag"} successful`, "success");
        // reset();
        methods.setValue("player", "");
      } else {
        toaster(data?.code || "Something went wrong", "error");
      }
    } catch (error) {
      // reset();
      methods.setValue("player", "");
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  return (
    <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={2} mt={1}>
        <Grid item xs={12} md={6}>
          <RHFRadioGroup
            label="Flag Type"
            name="flagType"
            options={playerTreatmentItems}
            size="small"
            sx={{ flexDirection: "row", alignItems: "center", gap: 2 }}
          />
        </Grid>
        <Grid item xs={12} md={6}></Grid>
        <Grid item xs={12} md={6}>
          {(!flag || flag === "1" || flag === "5") &&
            <RHFAutoComplete
              name="player"
              label="Player"
              getOptionLabel={(option) => option?.userName || ""}
              options={users || []}
              multiple={false}
              size="small"
              defaultValue={[]}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
              )}
              isDisabled={location?.state?.user}
            />}
          {flag === "0" &&
            <RHFTextField
              name="player"
              label="Player"
              size="small"
            />
          }
        </Grid>

        <Grid item xs={12} md={6}></Grid>

        <Grid item xs={4} md={6}>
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

export default SetFlagForm;
