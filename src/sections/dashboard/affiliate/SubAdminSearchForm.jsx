import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import { Grid, ListItem, Stack } from "@mui/material";
import React, { useMemo } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import { FormProvider } from "../../../components/hook-form";
import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import { rolePermissions } from "../../../constants/metaData";

const searchSubAdminsSchema = yup
  .object({
    operator: yup
      .object({
        value: yup.string().required("Operator is required"),
        label: yup.string(),
      })
      .nullable(),
  })
  .required()
  .strict();

const SubAdminSearchForm = ({
  searchSubAdmins,
  operators = [],
  isLoggedInUserOperator = false,
  user,
  isLoading = false,
}) => {
  const initialValues = useMemo(
    () => ({
      ...([rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
        user?.roleMask?.roleId
      )
        ? {
            operator: isLoggedInUserOperator ? user : {},
          }
        : {}),
    }),
    [user, isLoggedInUserOperator]
  );
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(searchSubAdminsSchema),
  });
  const { handleSubmit } = methods;

  const onSubmit = (formData) => {
    searchSubAdmins(formData);
  };
  return (
    <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={2} mt={1}>
        {[rolePermissions.ADMIN].includes(user?.roleMask?.roleId) ? (
          <>
            <Grid item xs={12} md={3}>
              <RHFAutoComplete
                name="operator"
                label="Operators"
                getOptionLabel={(option) => option?.userName || ""}
                options={operators || []}
                multiple={false}
                size="small"
                defaultValue={{}}
                isDisabled={isLoggedInUserOperator}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                renderOption={(props, option) => (
                  <ListItem {...props}>{option?.userName}</ListItem>
                )}
              />
            </Grid>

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
          </>
        ) : (
          ""
        )}
      </Grid>
    </FormProvider>
  );
};

export default SubAdminSearchForm;
