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
// import {
//   gameNames,
//   marginOnOptions,
//   onlyForMobilePlayOptions,
// } from "../../../constants/metaData";

const DistributorForm = ({
  isLoading = false,
  searchDistributor,
  user,
  isLoggedInUserSuperDis = false,
  isLoggedInUserOperator = false,
  operators = [],
}) => {
  const [
    superDistributorsList,
    isSuperDistributorLoading,
    fetchSuperDistributors,
  ] = useMetaData(apiRouter.GET_SUPER_DISTRIBUTORS, {}, true);

  const searchDistributorFormSchema = yup
    .object({
      ...([rolePermissions.ADMIN].includes(user?.roleMask?.roleId)
        ? {
            operator: yup
              .object({
                userName: yup.string().required("Operator is required"),
              })
              .nullable(),
          }
        : {}),
      superDistributor: yup
        .object({
          userName: yup.string().required("Super distributor is required"),
        })
        .nullable(),
      username: yup.string(),
      userCode: yup.string(),
      marginOn: yup.string(),
      onlyForMobilePlay: yup.string(),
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
      username: "",
      userCode: "",
      marginOn: "",
      onlyForMobilePlay: "",
      margin: "",
    }),
    [user, isLoggedInUserSuperDis, isLoggedInUserOperator]
  );
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(searchDistributorFormSchema),
  });
  const { handleSubmit, watch, setValue } = methods;

  const operator = watch("operator");

  useEffect(() => {
    if (operator && (operator?.id || operator?.userId)) {
      fetchSuperDistributors({ operatorId: operator?.id || operator?.userId });
    }
  }, [operator]);

  const onChangeHandler = (rank) => {
    rolesRankOrders
      .filter((item) => item.rank > rank)
      ?.forEach(({ role }) => setValue(role, {}));
  };

  const onSubmit = (formData) => {
    searchDistributor(formData);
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
              label="Super Distributor"
              getOptionLabel={(option) => option?.userName || ""}
              options={superDistributorsList || []}
              multiple={false}
              size="small"
              defaultValue={{}}
              isDisabled={isLoggedInUserSuperDis}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option?.userName}</ListItem>
              )}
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
            name="userCode"
            label="User Code"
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
        <Grid item xs={12} md={4}>
          <RHFRadioGroup
            label="Margin On"
            name="marginOn"
            options={marginOnOptions}
            size="small"
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <RHFRadioGroup
            label="Platform"
            name="onlyForMobilePlay"
            options={onlyForMobilePlayOptions}
            size="small"
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <RHFAutoComplete
            name="games"
            label="Game list"
            getOptionLabel={(option) => option?.label || ""}
            options={gameNames}
            multiple={true}
            size="small"
            defaultValue={[]}
            isOptionEqualToValue={(option, value) =>
              option.value === value.value
            }
            renderOption={(props, option) => (
              <ListItem {...props}>{option.label}</ListItem>
            )}
          />
        </Grid> */}
        {[rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
          user?.roleMask?.roleId
        ) ? (
          <Grid item xs={4} md={2}>
            <Stack spacing={1} direction="row">
              <LoadingButton
                variant="contained"
                size="small"
                fullWidth
                type="submit"
                loading={isLoading || isSuperDistributorLoading}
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

export default DistributorForm;
