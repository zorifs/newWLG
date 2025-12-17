import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import { Grid, ListItem, MenuItem, Stack } from "@mui/material";
import moment from "moment-mini";
import React, { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import {
  FormProvider,
  RHFDateTimePicker,
  RHFRadioGroup,
  RHFSelect,
} from "../../../components/hook-form";
import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import {
  dateRangeItems,
  onlyForMobilePlayOptions,
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import { apiRouter } from "../../../services/apis";
import {
  getDateRange,
  getPartnerTypesByUser,
  getSubRoleId,
} from "../../../utils/helper";

const turnoverReportSchema = yup
  .object({
    affiliate: yup.object({ userName: yup.string() }).nullable(),
    startDate: yup.date().nullable(),
    endDate: yup.date().nullable(),
    timePeriod: yup.number(),
    platform: yup.string(),
    reportBy: yup.string(),
    searchBy: yup.string(),
  })
  .required()
  .strict();

const TurnoverReportForm = ({ isLoading = false, handleTurnOverReport }) => {
  // Hooks
  const { user } = useAuth();
  const [users, isUserLoading, fetchUsersFromRoleId] = useMetaData(
    apiRouter.GET_USER_LIST_BY_ROLE_ID,
    {},
    true,
    true,
    true
  );

  // Hook Config
  const initialValues = useMemo(() => {
    return {
      affiliate: {},
      startDate: moment().startOf("date").toDate(),
      endDate: moment().endOf("day").toDate(),
      timePeriod: 1,
      platform: onlyForMobilePlayOptions[2]?.value?.toString(),
      reportBy: "",
      searchBy: "0",
    };
  }, [user, getSubRoleId, onlyForMobilePlayOptions]);

  // Constants
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(turnoverReportSchema),
  });
  const { handleSubmit, setValue, watch } = methods;
  const roleId = watch("searchBy");
  const selectedStartDate = watch("startDate");
  const selectedEndDate = watch("endDate");

  // Effects
  useEffect(() => {
    if (roleId !== "0") {
      fetchUsersFromRoleId({ roleId: +roleId, userId: user?.id });
      setValue("affiliate", {});
    }
  }, [roleId]);

  // Handlers
  const onSubmit = (formData) => {
    const { affiliate, startDate, endDate, searchBy, platform, reportBy } =
      formData;

    const bodyData = {
      affiliateId: searchBy === "0" ? user?.id : affiliate?.id,
      endDate: moment(endDate).format("YYYY-MM-DDTHH:mm:ss"),
      platform: +platform,
      roleId: searchBy === "0" ? +user?.roleMask?.roleId : +searchBy,
      startDate: moment(startDate).format("YYYY-MM-DDTHH:mm:ss"),
      reportBy,
    };
    handleTurnOverReport(bodyData, searchBy === "0");
  };

  const onChangeHandleTimeRange = (value) => {
    const rangeDates = getDateRange(value);
    setValue("startDate", rangeDates.startDate);
    setValue("endDate", rangeDates.endDate);
  };

  return (
    <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={2} mt={1}>
        <Grid item xs={12} md={6}>
          <RHFRadioGroup
            label="Search By"
            name="searchBy"
            options={getPartnerTypesByUser(user, true)}
            size="small"
            sx={{ flexDirection: "row", alignItems: "center", gap: 2 }}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <RHFAutoComplete
            name="affiliate"
            label="Affiliate"
            getOptionLabel={(option) => option?.userName || ""}
            options={users ? users : []}
            multiple={false}
            size="small"
            defaultValue={[]}
            isLoading={isUserLoading}
            isDisabled={roleId === "0"}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderOption={(props, option) => (
              <ListItem {...props}>{option.userName}</ListItem>
            )}
          />
        </Grid>
        <Grid item xs={12} md={2}></Grid>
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
            label="Start Date"
            size="small"
            maxDate={selectedEndDate || ""}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <RHFDateTimePicker
            name="endDate"
            label="End Date"
            size="small"
            minDate={selectedStartDate || ""}
          />
        </Grid>
        {/* <Grid item xs={12} md={6}>
          <RHFRadioGroup
            label="Report By"
            name="reportBy"
            options={reportByItems}
            size="small"
          />
        </Grid> */}
        <Grid item xs={12} md={6}>
          <RHFRadioGroup
            label="Platform"
            name="platform"
            options={onlyForMobilePlayOptions}
            size="small"
          />
        </Grid>

        <Grid item xs={4}>
          <Stack spacing={1} direction="row">
            <LoadingButton
              variant="contained"
              size="small"
              fullWidth
              type="submit"
              loading={isLoading || isUserLoading}
            >
              Search
            </LoadingButton>
          </Stack>
        </Grid>
      </Grid>
    </FormProvider>
  );
};

export default TurnoverReportForm;
