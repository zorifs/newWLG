import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import { Grid, ListItem, Stack } from "@mui/material";
import React, { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import {
  FormProvider,
  // RHFRadioGroup,
  // RHFTextField,
} from "../../../components/hook-form";

import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import { rolePermissions, rolesRankOrders } from "../../../constants/metaData";
import useMetaData from "../../../hooks/useMetaData";
import { apiRouter } from "../../../services/apis";

const AgentForm = ({
  searchAgents,
  user,
  isLoggedInUserDis = false,
  isLoggedInUserSuperDis = false,
  operators = [],
  isLoggedInUserOperator = false,
  isLoading = false,
}) => {
  const [superDistributors, isSuperDistributorLoading, fetchSuperDistributors] =
    useMetaData(apiRouter.GET_SUPER_DISTRIBUTORS, {}, true);

  const [distributors, isDistributorsLoading, fetchDistributors] = useMetaData(
    apiRouter.GET_DISTRIBUTORS,
    {},
    true,
    false,
    true
  );

  const searchAgentFormSchema = yup
    .object({
      ...([rolePermissions.OPERATOR, rolePermissions.ADMIN].includes(
        user?.roleMask?.roleId
      )
        ? {
            operator: yup
              .object({
                userName: yup.string().required("Operator is required"),
              })
              .nullable(),
          }
        : {}),
      ...([
        rolePermissions.OPERATOR,
        rolePermissions.ADMIN,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId)
        ? {
            superDistributor: yup
              .object({
                userName: yup
                  .string()
                  .required("Super distributor is required"),
              })
              .nullable(),
          }
        : {}),
      distributor: yup
        .object({ userName: yup.string().required("Distributor is required") })
        .nullable(),
      username: yup.string().trim("Enter valid username"),
      marginOn: yup.string(),
      margin: yup.string(),
    })
    .required()
    .strict();

  const initialValues = useMemo(
    () => ({
      ...([rolePermissions.OPERATOR].includes(user?.roleMask?.roleId)
        ? {
            operator: isLoggedInUserOperator ? user : {},
          }
        : {}),
      ...([rolePermissions.SUPER_DISTRIBUTOR].includes(user?.roleMask?.roleId)
        ? {
            superDistributor: isLoggedInUserSuperDis ? user : {},
          }
        : {}),
      ...([rolePermissions.DISTRIBUTOR].includes(user?.roleMask?.roleId)
        ? {
            distributor: isLoggedInUserDis ? user : {},
          }
        : {}),
      username: "",
      marginOn: "",
      margin: "",
    }),
    [user, isLoggedInUserSuperDis, isLoggedInUserDis, isLoggedInUserOperator]
  );

  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(searchAgentFormSchema),
  });
  const { handleSubmit, watch, setValue } = methods;

  const operator = watch("operator");
  const selectedSuperDis = watch("superDistributor");

  useEffect(() => {
    if (operator && (operator?.id || operator?.userId)) {
      fetchSuperDistributors({ operatorId: operator?.id || operator?.userId });
    }
  }, [operator]);

  useEffect(() => {
    if (selectedSuperDis && selectedSuperDis?.userId) {
      fetchDistributors({ superDistributorId: selectedSuperDis?.userId });
    }
  }, [selectedSuperDis]);

  const onChangeHandler = (rank) => {
    rolesRankOrders
      .filter((item) => item.rank > rank)
      ?.forEach(({ role }) => setValue(role, {}));
  };

  const onSubmit = (formData) => {
    searchAgents(formData);
  };
  return (
    <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={2} mt={1}>
        {[rolePermissions.ADMIN].includes(user?.roleMask?.roleId) ? (
          <Grid item xs={12} md={3}>
            <RHFAutoComplete
              name="operator"
              label="Operator"
              getOptionLabel={(option) => option?.userName || ""}
              options={operators || []}
              multiple={false}
              size="small"
              defaultValue={{}}
              isDisabled={isLoggedInUserOperator}
              onChangeHandler={onChangeHandler}
              rank={rolePermissions.OPERATOR}
              isOptionEqualToValue={(option, value) => option.id === value.id}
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
          <Grid item xs={12} md={3}>
            <RHFAutoComplete
              name="superDistributor"
              label="Super Distributor Id"
              getOptionLabel={(option) => option?.userName || ""}
              options={superDistributors || []}
              multiple={false}
              size="small"
              defaultValue={{}}
              isDisabled={isLoggedInUserSuperDis}
              onChangeHandler={onChangeHandler}
              rank={rolePermissions.SUPER_DISTRIBUTOR}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
              )}
              isLoading={isSuperDistributorLoading}
            />
          </Grid>
        ) : (
          ""
        )}
        {[
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
        ].includes(user?.roleMask?.roleId) ? (
          <Grid item xs={12} md={3}>
            <RHFAutoComplete
              name="distributor"
              label="Distributor"
              getOptionLabel={(option) => option?.userName || ""}
              options={distributors || []}
              multiple={false}
              size="small"
              defaultValue={{}}
              isDisabled={isLoggedInUserDis}
              onChangeHandler={onChangeHandler}
              rank={rolePermissions.DISTRIBUTOR}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
              )}
              isLoading={isDistributorsLoading}
            />
          </Grid>
        ) : (
          ""
        )}
        {/* <Grid item xs={12} md={3}>
          <RHFTextField
            name="username"
            label="Username"
            placeholder=""
            size="small"
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <RHFTextField
            type="number"
            name="margin"
            label="Margin"
            placeholder=""
            size="small"
          />
        </Grid>
        <Grid item xs={12}>
          <RHFRadioGroup
            label="Margin On"
            name="marginOn"
            options={marginOnOptions}
            size="small"
          />
        </Grid> */}
        {[
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
        ].includes(user?.roleMask?.roleId) ? (
          <Grid item xs={4} md={2}>
            <Stack spacing={1} direction="row">
              <LoadingButton
                variant="contained"
                size="small"
                fullWidth
                type="submit"
                loading={
                  isDistributorsLoading ||
                  isSuperDistributorLoading ||
                  isLoading
                }
              >
                Search
              </LoadingButton>
            </Stack>
          </Grid>
        ) : (
          ""
        )}
      </Grid>
    </FormProvider>
  );
};

export default AgentForm;
