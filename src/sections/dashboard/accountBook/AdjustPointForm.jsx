import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import { Chip, Grid, ListItem, MenuItem, Stack } from "@mui/material";
import React, { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { useLocation } from "react-router";
import * as yup from "yup";
import {
  FormProvider,
  RHFRadioGroup,
  RHFSelect,
  RHFTextField,
} from "../../../components/hook-form";
import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import {
  adjustmentTypeItems,
  rolePermissions,
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useToaster from "../../../hooks/useToaster";
import { axiosPost } from "../../../services";
import { apiRouter } from "../../../services/apis";
// import { fNumber } from "../../../utils/formatNumber";
import { getPartnerTypesByUser } from "../../../utils/helper";

const adjustPointSchema = yup
  .object({
    roleMask: yup.string().required("Partner type is required"),
    amount: yup
      .string()
      .trim("Enter valid amount")
      .test("no-leading-zero", "Enter valid amount", (value) => {
        return !/^0\d+$/.test(value);
      })
      .required("Amount is required"),
    adjustmentType: yup.string().required("Adjust type is required"),
    affiliateUser: yup
      .object({
        userName: yup.string().required("Partner is required"),
      })
      .required("Partner is required")
      .nullable(),
  })
  .required()
  .strict();

const AdjustPointForm = () => {
  // Hook form config

  const { user, updateUserBalance } = useAuth();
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
      affiliateUser: location?.state?.user
        ? { ...location?.state?.user, id: location?.state?.user?.userId }
        : {},
      amount: "",
      adjustmentType: "",
      roleMask: location?.state?.user
        ? location?.state?.user?.roleId?.toString()
        : [rolePermissions.AGENT].includes(user?.roleMask?.roleId)
          ? "1"
          : "",
    }),
    [location?.state?.user]
  );
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(adjustPointSchema),
  });
  const {
    handleSubmit,
    formState: { isSubmitting },
    reset,
    watch,
    setValue,
  } = methods;

  const roleId = watch("roleMask");
  const selectedPartner = watch("affiliateUser");
  if (location?.state?.user) {
    selectedPartner.realChips = location?.state?.user.points;
  }

  useEffect(() => {
    if (roleId) {
      fetchUsersFromRoleId({ roleId: +roleId, userId: user?.id });
    }
  }, [roleId]);

  const onSubmit = async (formData) => {
    const { roleMask, affiliateUser, adjustmentType, amount } = formData;
    const finalAmount = adjustmentType === "credit" ? +amount : -amount;
    const bodyData = {
      roleMask: +roleMask,
      userId: user?.id,
      affiliateId: affiliateUser?.id,
      amount: finalAmount,
    };

    try {
      const res = await axiosPost(apiRouter.ADJUST_POINTS, bodyData);
      const { data, status } = res;
      if (status) {
        let realChips = localStorage.getItem("userChips") - finalAmount;
        localStorage.setItem("userChips", realChips);
        if (location?.state?.user) {
          selectedPartner.realChips = selectedPartner?.realChips + finalAmount;
          location.state.user = null;
        }
        await updateUserBalance(finalAmount * -1);
        toaster(data?.code || `Points adjust successfully`, "success");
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
      <Grid container spacing={2} >
        <Grid item xs={0} md={2} />
        <Grid item xs={12} md={10}>
          <RHFRadioGroup
            label="Partner Type"
            name="roleMask"
            options={getPartnerTypesByUser(user)}
            size="small"
            isDisabled={location?.state?.user}
            onChangeListener={() => setValue("affiliateUser", {})}
          />
        </Grid>
        {/* <Grid item xs={0} md={4}></Grid> */}
        <Grid item xs={0} md={2}></Grid>
        <Grid item xs={12} md={6}>
          <RHFAutoComplete
            name="affiliateUser"
            label="Partner"
            getOptionLabel={(option) => option?.userName || ""}
            options={users ? users : []}
            multiple={false}
            size="small"
            defaultValue={[]}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderOption={(props, option) => (
              <ListItem {...props}>{option.userName}</ListItem>
            )}
            isDisabled={location?.state?.user}
          />
        </Grid>
        {selectedPartner?.id ? (
          <>
            <Grid item xs={12} md={4}>
              <Chip
                label={`Wallet Balance: ${selectedPartner?.realChips !== null
                  ? selectedPartner?.realChips?.toString().replace(/(\d)(?=(\d\d)+\d$)/g, "$1,")
                  : 0
                  }`}
                color="primary"
                variant="filled"
              />
            </Grid>

          </>
        ) : <Grid item xs={0} md={4}></Grid>}


        <Grid item xs={0} md={2}></Grid>
        <Grid item xs={12} md={6}>
          <RHFSelect name="adjustmentType" label="Adjust" size="small">
            <MenuItem value="">Select type</MenuItem>
            {adjustmentTypeItems.map((item) => (
              <MenuItem value={item.value} key={item.value}>
                {item.label}
              </MenuItem>
            ))}
          </RHFSelect>
        </Grid>
        <Grid item xs={0} md={4}></Grid>
        <Grid item xs={0} md={2}></Grid>
        <Grid item xs={12} md={6}>
          <RHFTextField
            name="amount"
            label="Amount"
            placeholder="Amount"
            size="small"
            type="number"
            InputProps={{ inputProps: { min: 1, max: 999999 } }}
          />
        </Grid>
        <Grid item xs={0} md={4}></Grid>
        <Grid item xs={3} md={3}></Grid>
        <Grid item xs={4} md={3}>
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

export default AdjustPointForm;
