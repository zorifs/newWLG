import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import { Grid, ListItem, Stack } from "@mui/material";
import React, { useMemo } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import { FormProvider } from "../../../components/hook-form";
import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import { rolePermissions } from "../../../constants/metaData";

const searchSuperDistributorFormSchema = yup
  .object({
    operator: yup
      .object({ userName: yup.string().required("Operator is required") })
      .nullable(),
    username: yup.string(),
    userCode: yup.string(),
    marginOn: yup.string(),
    onlyForMobilePlay: yup.string(),
    margin: yup.string(),
  })
  .required()
  .strict();

const SuperDistributorForm = ({
  isLoading = false,
  user,
  searchDistributor,
  operators,
  isLoggedInUserOperator = false,
}) => {
  const initialValues = useMemo(
    () => ({
      ...([rolePermissions.OPERATOR].includes(user?.roleMask?.roleId)
        ? {
            operator: user || {},
          }
        : {}),
      username: "",
      userCode: "",
      marginOn: "",
      onlyForMobilePlay: "",
      margin: "",
    }),
    [user]
  );
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(searchSuperDistributorFormSchema),
  });
  const { handleSubmit } = methods;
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
              options={operators}
              multiple={false}
              size="small"
              defaultValue={{}}
              isDisabled={isLoggedInUserOperator}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderOption={(props, option) => (
                <ListItem {...props}>{option.userName}</ListItem>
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
        <Grid item xs={12} md={3}>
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
        {[rolePermissions.ADMIN].includes(user?.roleMask?.roleId) ? (
          <Grid item xs={4} md={2}>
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
        ) : (
          ""
        )}
      </Grid>
    </FormProvider>
  );
};

export default SuperDistributorForm;
