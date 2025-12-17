import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import { Grid, ListItem, MenuItem, Stack } from "@mui/material";
import moment from "moment-mini";
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import {
  FormProvider,
  RHFDateTimePicker,
  RHFRadioGroup,
  RHFSelect,
} from "../../../components/hook-form";
import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import { dateRangeItems } from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import { apiRouter } from "../../../services/apis";
import { getDateRange, getPartnerTypesByUser } from "../../../utils/helper";

const pointFileSchema = yup
  .object({
    startDate: yup.date(),
    endDate: yup.date(),
    timePeriod: yup.number(),
    userId: yup.object().nullable(),
    processedBy: yup.object().nullable(),
    userSearchBy: yup.string(),
    affiliateSearchBy: yup.string(),
  })
  .required()
  .strict();

const PointFileForm = ({ isLoading = false, handlePointFileReport }) => {
  const initialValues = {
    startDate: moment().startOf("day").toDate(),
    endDate: moment().endOf("day").toDate(),
    timePeriod: 1,
    userId: {},
    processedBy: {},
    userSearchBy: "-1",
    affiliateSearchBy: "-1",
  };
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(pointFileSchema),
  });
  const [users, isUserLoading, fetchUsersFromRoleId] = useMetaData(
    apiRouter.GET_USER_LIST_BY_ROLE_ID,
    {},
    true,
    true,
    true
  );
  const [
    affiliateUsers,
    isAffiliateUserLoading,
    fetchAffiliateUsersFromRoleId,
  ] = useMetaData(apiRouter.GET_USER_LIST_BY_ROLE_ID, {}, true, true, true);
  const { user } = useAuth();

  const { handleSubmit, setValue, watch } = methods;

  const selectedStartDate = watch("startDate");
  const selectedEndDate = watch("endDate");
  const roleId = watch("userSearchBy");
  const affiliateSearchBy = watch("affiliateSearchBy");

  useEffect(() => {
    if (roleId !== "0") {
      fetchUsersFromRoleId({ roleId: +roleId, userId: user?.id });
      setValue("userId", {});
    } else {
      setValue("userId", user);
    }
  }, [roleId]);

  useEffect(() => {
    if (affiliateSearchBy !== "0") {
      fetchAffiliateUsersFromRoleId({
        roleId: +affiliateSearchBy,
        userId: user?.id,
      });
      setValue("processedBy", {});
    } else {
      setValue("processedBy", user);
    }
  }, [affiliateSearchBy]);

  const onSubmit = (formData) => {
    const { startDate, endDate, userId, processedBy } = formData;
    const bodyData = {
      ...(processedBy?.id ? { affiliateId: +processedBy?.id } : {}),
      endDate: moment(endDate).utc().format("YYYY-MM-DDTHH:mm:ss"),
      ...(userId?.id ? { userId: +userId?.id } : {}),
      startDate: moment(startDate).utc().format("YYYY-MM-DDTHH:mm:ss"),
      ...(roleId !== "-1" ? { selectedRole: +roleId } : {}),
      ...(affiliateSearchBy !== "-1" ? { affiliateRole: +affiliateSearchBy } : {}),
    };
    handlePointFileReport(bodyData);
  };

  const onChangeHandleTimeRange = (value) => {
    const rangeDates = getDateRange(value);
    setValue("startDate", rangeDates?.startDate);
    setValue("endDate", rangeDates?.endDate);
  };
  // const processedByValue = watch("processedBy");
  // const userId = watch("userId");

  return (
    <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={2} mt={1}>
        <Grid item xs={12} md={4}>
          <RHFSelect
            name="timePeriod"
            label="Time Period"
            size="small"
            onBlurHandler={onChangeHandleTimeRange}
          >
            {dateRangeItems &&
              dateRangeItems.map((item) => (
                <MenuItem value={item.value} key={item.value}>
                  {item.label}
                </MenuItem>
              ))}
          </RHFSelect>
        </Grid>
        <Grid item xs={12} md={4}>
          <RHFDateTimePicker
            name="startDate"
            label="Start Date (DD/MM/YYYY HH:MM)"
            size="small"
            minDate={""}
            maxDate={selectedEndDate ? selectedEndDate : ""}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <RHFDateTimePicker
            name="endDate"
            label="End Date (DD/MM/YYYY HH:MM)"
            size="small"
            minDate={selectedStartDate ? selectedStartDate : ""}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <RHFRadioGroup
            label="User Search By"
            name="userSearchBy"
            options={[{ label: "All", value: "-1" }, ...getPartnerTypesByUser(user, true)]}
            size="small"
            sx={{ flexDirection: "row", alignItems: "center", gap: 2 }}
          />
        </Grid>
        {roleId !== "0" && roleId !== "-1" ? (
          <Grid item xs={12} md={6}>
            <RHFAutoComplete
              name="userId"
              label="User"
              getOptionLabel={(option) => option?.userName || ""}
              options={users ? users : []}
              multiple={false}
              size="small"
              defaultValue={[]}
              isLoading={isUserLoading}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
              )}
            />
          </Grid>
        ) : (
          <Grid item xs={12} md={6}></Grid>
        )}
        <Grid item xs={12} md={6}>
          <RHFRadioGroup
            label="Affiliate Search By"
            name="affiliateSearchBy"
            options={[{ label: "All", value: "-1" }, ...getPartnerTypesByUser(user, true)]}
            size="small"
            sx={{ flexDirection: "row", alignItems: "center", gap: 2 }}
          />
        </Grid>
        {affiliateSearchBy !== "0" && affiliateSearchBy !== "-1" ? (
          <Grid item xs={12} md={6}>
            <RHFAutoComplete
              name="processedBy"
              label="Processed By"
              getOptionLabel={(option) => option?.userName || ""}
              options={affiliateUsers ? affiliateUsers : []}
              multiple={false}
              size="small"
              defaultValue={[]}
              isLoading={isAffiliateUserLoading}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
              )}
            />
          </Grid>
        ) : (
          <Grid item xs={12} md={6}></Grid>
        )}

        <Grid item xs={4} md={4}>
          <Stack spacing={1} direction="row">
            <LoadingButton
              variant="contained"
              size="small"
              fullWidth
              type="submit"
              loading={isLoading}
            /* disabled={(affiliateSearchBy !== "0" && affiliateSearchBy !== "-1" && !processedByValue.id)||
              (roleId !== "0" && roleId !== "-1"&& !userId.id)
            } */
            >
              Search
            </LoadingButton>
          </Stack>
        </Grid>
        <Grid item xs={4} md={4}></Grid>
      </Grid>
    </FormProvider>
  );
};

export default PointFileForm;
