import { yupResolver } from "@hookform/resolvers/yup";
import { CheckBox, CheckBoxOutlineBlank } from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import {
  Checkbox,
  Chip,
  Divider,
  Grid,
  ListItem,
  MenuItem,
  Stack,
  Typography,
} from "@mui/material";
import moment from "moment-mini";
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import {
  FormProvider,
  RHFDateTimePicker,
  RHFRadioGroup,
  RHFSelect,
  RHFTextField,
} from "../../../components/hook-form";
import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import {
  dateRangeItems,
  onlyForMobilePlayOptions,
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import { apiRouter } from "../../../services/apis";
import { getDateRange, getPartnerTypesByUser } from "../../../utils/helper";
const gameHistoryGeneralSchema = yup
  .object({
    gameName: yup
      .array(yup.object({ value: yup.string(), label: yup.string() }))
      .nullable(),
    affiliate: yup
      .object({ value: yup.string(), label: yup.string() })
      .nullable(),
    startDate: yup.date().nullable(),
    endDate: yup.date().nullable(),
    timePeriod: yup.number(),
    platform: yup.string(),
    handId: yup.string(),
    searchBy: yup.string(),
  })
  .required()
  .strict();

const GameHistoryReport = ({
  handleGameReport,
  handleGameReportWithHandId,
}) => {
  const initialValues = {
    gameName: [],
    affiliate: {},
    startDate: moment().startOf("day"),
    endDate: moment().endOf("day").toDate(),
    timePeriod: 0,
    platform: onlyForMobilePlayOptions[2]?.value?.toString(),
    handId: "",
  };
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

  const { user } = useAuth();
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(gameHistoryGeneralSchema),
  });
  const { setValue, watch, getValues } = methods;
  const roleId = watch("searchBy");
  const selectedGameList = watch("gameName");
  const UNIVERSAL_ID = 9999999999;

  useEffect(() => {
    if (roleId) {
      fetchUsersFromRoleId({ roleId: +roleId, userId: user?.id });
      setValue("affiliate", {});
    }
  }, [roleId]);

  const onSubmit = async (isHandIdSearch) => {
    const formData = getValues();
    const {
      affiliate,
      startDate,
      endDate,
      searchBy,
      platform,
      gameName,
      handId,
    } = formData;

    const gameList = gameName
      ?.filter(({ id }) => id !== UNIVERSAL_ID)
      ?.map((item) => +item.id);

    const bodyData = {
      affiliateId: affiliate?.id,
      endDate: moment(endDate).format("YYYY-MM-DDTHH:mm:ss"),
      gameList,
      platform: +platform,
      ...(searchBy ? { roleId: +searchBy } : {}),
      startDate: moment(startDate).format("YYYY-MM-DDTHH:mm:ss"),
      pageNo: 0,
    };

    if (isHandIdSearch) {
      handleGameReportWithHandId(handId ? { handId: handId } : bodyData);
    } else {
      handleGameReport(bodyData);
    }
  };

  const onChangeHandleTimeRange = (value) => {
    const rangeDates = getDateRange(value);
    setValue("startDate", rangeDates?.startDate);
    setValue("endDate", rangeDates?.endDate);
  };

  const onChangeAllHandler = (e, selected) => {
    const {
      target: { value },
    } = e;

    if (GAME_LIST && GAME_LIST.length > 0) {
      const isAllExist = GAME_LIST.every(({ id }) =>
        selected.some((item) => item.id === id)
      );
      if (+value === UNIVERSAL_ID) {
        if (selectedGameList.some((item) => item.id === UNIVERSAL_ID)) {
          setValue("gameName", []);
        } else {
          setValue("gameName", [
            { gameName: "Select All", id: UNIVERSAL_ID },
            ...GAME_LIST,
          ]);
        }
      } else if (selected.length === 0) {
        setValue("gameName", []);
      } else if (isAllExist) {
        setValue("gameName", [
          { gameName: "Select All", id: UNIVERSAL_ID },
          ...selected,
        ]);
      } else if (!isAllExist) {
        setValue(
          "gameName",
          selected.filter((item) => item.id !== UNIVERSAL_ID)
        );
      }
    }
  };

  const onRemoveGame = (id) => {
    if (!id) return;
    if (id === UNIVERSAL_ID) {
      setValue("gameName", []);
    } else
      setValue(
        "gameName",
        selectedGameList
          .filter((item) => item.id !== id)
          .filter((item) => item.id !== UNIVERSAL_ID)
      );
  };

  return (
    <FormProvider methods={methods}>
      <Grid container spacing={2} my={1}>
        <Grid item xs={12} md={6}>
          <RHFRadioGroup
            label="Search By"
            name="searchBy"
            options={getPartnerTypesByUser(user)}
            size="small"
            sx={{ flexDirection: "row", alignItems: "center", gap: 2 }}
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <RHFAutoComplete
            name="affiliate"
            label="Player"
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
            label="Game list"
            getOptionLabel={(option) => option?.displayName || ""}
            options={
              [
                ...(GAME_LIST && GAME_LIST.length > 0
                  ? [{ displayName: "Select All", id: UNIVERSAL_ID }]
                  : []),
                ...(GAME_LIST && GAME_LIST.length > 0 ? GAME_LIST : []),
              ] || []
            }
            multiple={true}
            size="small"
            defaultValue={[]}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            isLoading={isFetchingGameList}
            renderOption={(props, option) => (
              <ListItem {...props}>
                <Checkbox
                  icon={<CheckBoxOutlineBlank fontSize="small" />}
                  checkedIcon={<CheckBox fontSize="small" />}
                  checked={selectedGameList.some(({ id }) => id === option?.id)}
                  value={option.id}
                />
                {option?.displayName}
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
                  .map((item) => item.displayName);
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

        <Grid item xs={12} md={4}>
          <RHFSelect
            name="timePeriod"
            label="Time Period"
            size="small"
            onBlurHandler={onChangeHandleTimeRange}
          >
            <MenuItem value={0}>Select Time Period</MenuItem>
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
            minDate={""}
          />
        </Grid>

        <Grid item xs={12} md={4}>
          <RHFDateTimePicker
            name="endDate"
            label="End Date"
            size="small"
            minDate={""}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <RHFRadioGroup
            label="Platform"
            name="platform"
            options={onlyForMobilePlayOptions}
            size="small"
            sx={{ flexDirection: "row", alignItems: "center", gap: 2 }}
            isTypeCase
          />
        </Grid>
        <Grid item xs={4} md={3}>
          <Stack spacing={1} direction="row">
            <LoadingButton
              variant="contained"
              size="small"
              fullWidth
              type="button"
              onClick={() => onSubmit(false)}
            >
              Search
            </LoadingButton>
          </Stack>
        </Grid>
      </Grid>
      <Divider />
      <Grid container spacing={2} my={1}>
        <Grid item xs={12} md={6}>
          <RHFTextField
            name="handId"
            label="Search for a particular HandId"
            placeholder=""
            size="small"
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <LoadingButton
            variant="contained"
            size="small"
            fullWidth
            type="button"
            onClick={() => onSubmit(true)}
          >
            Search by Hands
          </LoadingButton>
        </Grid>
      </Grid>
    </FormProvider>
  );
};

export default GameHistoryReport;
