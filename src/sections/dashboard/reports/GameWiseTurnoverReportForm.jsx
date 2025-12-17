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

const gameWiseTurnoverReportSchema = yup
  .object({
    affiliate: yup.object({ userName: yup.string() }).nullable(),
    startDate: yup.date(),
    endDate: yup.date(),
    timePeriod: yup.number(),
    gameNames: yup
      .array(yup.object({ value: yup.string(), label: yup.string() }))
      .nullable(),
  })
  .required()
  .strict();

const GameWiseTurnoverReportForm = ({
  isLoading = false,
  handleGameWiseTurnOverReport,
}) => {
  const [users, isUserLoading, fetchUsersFromRoleId] = useMetaData(
    apiRouter.GET_USER_LIST_BY_ROLE_ID,
    {},
    true,
    true,
    true
  );
  const [GAME_LIST, isFetchingGameList] = useMetaData(apiRouter.GET_GAMES, {
    active: true,
  });
  const initialValues = {
    affiliate: {},
    startDate: moment().startOf("day"),
    endDate: moment().endOf("day").toDate(),
    timePeriod: 0,
    gameNames: [],
  };

  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(gameWiseTurnoverReportSchema),
  });
  const { user } = useAuth();

  const { handleSubmit, setValue, watch } = methods;
  const roleId = watch("searchBy");

  useEffect(() => {
    if (roleId) {
      fetchUsersFromRoleId({ roleId: +roleId, userId: user?.id });
    }
  }, [roleId]);

  const onSubmit = (formData) => {
    const { affiliate, startDate, endDate, searchBy, gameNames } = formData;
    const gameList = gameNames.map((item) => +item.id);

    const bodyData = {
      affiliateId: affiliate?.id,
      endDate: moment(endDate).format("YYYY-MM-DDTHH:mm:ss"),
      startDate: moment(startDate).format("YYYY-MM-DDTHH:mm:ss"),
      roleId: +searchBy,
      gameList,
    };
    handleGameWiseTurnOverReport(bodyData);
  };

  const onChangeHandleTimeRange = (value) => {
    const rangeDates = getDateRange(value);
    setValue("startDate", rangeDates.startDate);
    setValue("endDate", rangeDates.endDate);
  };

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
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <RHFDateTimePicker
            name="endDate"
            label="End Date (DD/MM/YYYY HH:MM)"
            size="small"
            minDate={""}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <RHFRadioGroup
            label="Search By"
            name="searchBy"
            options={getPartnerTypesByUser(user)}
            size="small"
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <RHFAutoComplete
            name="affiliate"
            label="Affiliate"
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
        <Grid item xs={12} md={3}>
          <RHFAutoComplete
            name="gameName"
            label="Game Name"
            getOptionLabel={(option) => option?.displayName || ""}
            options={GAME_LIST || []}
            multiple={true}
            size="small"
            defaultValue={[]}
            isLoading={isFetchingGameList}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderOption={(props, option) => (
              <ListItem {...props}>{option.displayName}</ListItem>
            )}
          />
        </Grid>
        <Grid item xs={4}>
          <Stack spacing={1} direction="row">
            <LoadingButton
              variant="contained"
              size="small"
              fullWidth
              type="submit"
              loading={isLoading || isFetchingGameList || isUserLoading}
            >
              Search
            </LoadingButton>
          </Stack>
        </Grid>
      </Grid>
    </FormProvider>
  );
};

export default GameWiseTurnoverReportForm;
