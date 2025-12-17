import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import { Grid, MenuItem, Stack } from "@mui/material";
import axios from "axios";
import { debounce } from "lodash";
import moment from "moment-mini";
import React, { useCallback, useMemo } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import {
  FormProvider,
  RHFDatePicker,
  RHFRadioGroup,
  RHFSelect,
  RHFTextField,
} from "../../../components/hook-form";

import { HOST_API } from "../../../config";
import {
  onlineStatusItems,
  searchByItems,
  statusItems,
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import { apiRouter } from "../../../services/apis";
import { getPartnerTypesByUser, getSubRoleId } from "../../../utils/helper";

const searchUserOrTerminalFormSchema = yup
  .object({
    userId: yup.string().trim(),
    affiliateName: yup
      .string()
      .trim("Enter valid affiliate name")
      .matches(/^[A-Za-z][A-Za-z0-9]*$/, {
        message:
          "Affiliate name must start with a letter and contain only letters and numbers",
        excludeEmptyString: true,
      })
      .max(16, "Affiliate name is too long - should be at most 16 characters")
      .notRequired(),
    status: yup.string(),
    onlineStatus: yup.string(),
    role: yup.string(),
    startDate: yup.date().nullable(),
    endDate: yup.date().nullable(),
    userName: yup
      .string()
      .trim("Enter valid user name")
      .matches(/^[A-Za-z][A-Za-z0-9]*$/, {
        message:
          "User name must start with a letter and contain only letters and numbers",
        excludeEmptyString: true,
      })
      .max(16, "User name is too long - should be at most 16 characters")
      .notRequired(),
  })
  .required()
  .strict(true);

const PlayerSearchForm = ({ onSearchUsers, isLoading = false }) => {
  const { user } = useAuth();

  const initialValues = useMemo(
    () => ({
      userId: "",
      affiliateName: "",
      onlineStatus: "",
      role: user
        ? getSubRoleId(user?.roleMask?.roleId)?.toString()
        : searchByItems.at(0).value?.toString() || "",
      status: "",
      startDate: new Date("01-01-2023") || null,
      endDate: new Date() || null,
      userName: "",
    }),
    [user]
  );

  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(searchUserOrTerminalFormSchema),
  });
  const { handleSubmit, watch, setError, clearErrors } = methods;

  const selectedStartDate = watch("startDate");
  const selectedEndDate = watch("endDate");
  const onSubmit = (formData) => {
    const {
      affiliateName,
      onlineStatus,
      role,
      status,
      startDate,
      endDate,
      userName,
    } = formData;

    const bodyData = {
      affiliateName: affiliateName,
      onlineStatus: onlineStatus ? +onlineStatus : -1,
      roleId: +role,
      status: status ? +status : -1,
      startDate: moment(startDate).format("YYYY-MM-DDTHH:mm:ss"),
      endDate: moment(endDate).endOf("day").format("YYYY-MM-DDTHH:mm:ss"),
      userName,
    };
    onSearchUsers(bodyData);
  };

  let cancelTokenParent;
  let cancelToken;
  const onChangeUsername = async (value) => {
    if (String(value).length === 0) {
      clearErrors("userName");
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
        return setError("userName", {
          message: "User doesn't exist",
        });
      } else {
        clearErrors("userName");
        return;
      }
    } catch (error) {
      clearErrors("userName");
    }
  };
  const onChangeParent = async (value) => {
    if (String(value).length === 0) {
      clearErrors("affiliateName");
      return;
    }
    if (cancelTokenParent) {
      cancelTokenParent.cancel("Operation cancelled");
    }

    cancelTokenParent = axios.CancelToken.source();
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
          cancelToken: cancelTokenParent.token,
        }
      );
      if (result?.data) {
        return setError("affiliateName", {
          message: "Parent doesn't exist",
        });
      } else {
        clearErrors("affiliateName");
        return;
      }
    } catch (error) {
      clearErrors("affiliateName");
    }
  };

  const debounceSearchOnChangeParentName = useCallback(
    debounce(onChangeParent, 100),
    []
  );
  const debounceSearchOnChangeUsername = useCallback(
    debounce(onChangeUsername, 100),
    []
  );

  return (
    <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={2} mt={1}>
        <Grid item xs={12} md={6}>
          <RHFRadioGroup
            name="role"
            options={getPartnerTypesByUser(user)}
            size="small"
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <RHFDatePicker
            name="startDate"
            label="Start Date"
            size="small"
            maxDate={selectedEndDate || ""}
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <RHFDatePicker
            name="endDate"
            label="End Date"
            size="small"
            minDate={selectedStartDate || ""}
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <RHFTextField
            name="userName"
            label="User Name"
            placeholder=""
            size="small"
            onChangeHandler={debounceSearchOnChangeUsername}
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <RHFTextField
            name="affiliateName"
            label="Parent Name"
            placeholder=""
            size="small"
            onChangeHandler={debounceSearchOnChangeParentName}
          />
        </Grid>

        <Grid item xs={12} md={3}>
          <RHFSelect name="status" label="Status" size="small">
            {statusItems &&
              statusItems.map((item) => (
                <MenuItem value={item.id} key={item.value} sx={{
                  "&:hover": {
                    backgroundColor: "primary.lighter",
                    color: "primary.main"
                  }
                }}>
                  {item.label}
                </MenuItem>
              ))}
          </RHFSelect>
        </Grid>
        <Grid item xs={12} md={3}>
          <RHFSelect name="onlineStatus" label="Online Status" size="small">
            {onlineStatusItems &&
              onlineStatusItems.map((item) => (
                <MenuItem value={item.id} key={item.value} sx={{
                  "&:hover": {
                    backgroundColor: "primary.lighter",
                    color: "primary.main"
                  }
                }}>
                  {item.label}
                </MenuItem>
              ))}
          </RHFSelect>
        </Grid>

        <Grid item xs={4} md={3}>
          <Stack spacing={1} direction="row">
            <LoadingButton
              variant="contained"
              size="small"
              fullWidth
              type="submit"
              loading={isLoading}
            >
              Search
            </LoadingButton>
          </Stack>
        </Grid>
      </Grid>
    </FormProvider>
  );
};

export default PlayerSearchForm;
