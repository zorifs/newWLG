import { yupResolver } from "@hookform/resolvers/yup";
import {
  CheckBox,
  CheckBoxOutlineBlank,
  ChevronRight,
  ExpandMore,
} from "@mui/icons-material";
import { LoadingButton } from "@mui/lab";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  DialogActions,
  DialogContent,
  Grid,
  ListItem,
  Typography,
} from "@mui/material";
import { TreeView } from "@mui/x-tree-view";
import axios from "axios";
import { debounce } from "lodash";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import DialogAnimate from "../../../components/animate/DialogAnimate";
import CheckboxTreeItem from "../../../components/CheckboxTreeItem";
import DialogHeader from "../../../components/dialog/DialogHeader";
import { FormProvider, RHFTextField } from "../../../components/hook-form";
import RHFAutoComplete from "../../../components/hook-form/RHFAutoComplete";
import Loader from "../../../components/Loader";
import { HOST_API } from "../../../config";
import { rolePermissions } from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useToaster from "../../../hooks/useToaster";
import { axiosPost, axiosPut } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { convertData } from "../../../utils/helper";

const AddUserForm = ({
  open,
  onClose,
  isEdit = false,
  editUser = null,
  operators = [],
  isLoginUserIsOperator = false,
}) => {
  const [checkedIds, setCheckedIds] = useState([]);
  const [userRoles, setUserRoles] = useState([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [roleMenus, isMenuLoading, fetchRoleBasedMenus] = useMetaData(
    apiRouter.GET_ROLE_MENUS,
    {},
    true,
    true,
    true
  );

  const [superDistributorsList, isLoading, fetchSuperDistributors] =
    useMetaData(apiRouter.GET_SUPER_DISTRIBUTORS, {}, true);

  const { user } = useAuth();
  const { toaster } = useToaster();

  const addUserFormSchema = yup
    .object({
      ...([rolePermissions.ADMIN].includes(user?.roleMask?.roleId)
        ? {
            operator: yup
              .object({
                userName: yup.string().required("Operator is required"),
              })
              .required("Operator is required")
              .nullable(),
          }
        : {}),
      userName: yup
        .string()
        .trim("Enter valid username")
        .required("Username is required")
        .min(4, "Username is too short")
        .max(12, "Username is too long - should be at most 12 characters")
        .matches(
          /^[A-Za-z][A-Za-z0-9]*$/,
          "Username must start with a letter, and only contain letters and numbers"
        ),
      ...(!isEdit
        ? {
            password: yup
              .string()
              .trim("Enter valid password")
              .required("Password is required")
              .min(5, "Password is too short - should be at least 5 characters")
              .max(
                16,
                "Password is too long - should be at most 16 characters"
              ),
          }
        : {}),
      superDistributors: yup
        .array(yup.object({ value: yup.string(), label: yup.string() }))
        .nullable()
        .min(1, "Super Distributor is required"),
      numberOfDays: yup
        .string()
        .trim("Enter valid no Of Days")
        .test("no-leading-zero", "Enter valid days", (value) => {
          return !/^0\d+$/.test(value);
        })
        .required("No Of Days is required"),
    })
    .required()
    .strict();

  const initialValues = useMemo(
    () => ({
      userName: editUser?.name || "",
      superDistributors:
        (editUser?.affiliateEntityList &&
          editUser?.affiliateEntityList?.length &&
          editUser?.affiliateEntityList?.map((item) => {
            return { ...item?.affiliate, userId: item?.affiliate?.id };
          })) ||
        [],
      numberOfDays: editUser?.numberOfDays?.toString() || "",
      ...(!isEdit
        ? {
            password: "",
          }
        : {}),
      ...([rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
        user?.roleMask?.roleId
      )
        ? {
            operator: isLoginUserIsOperator
              ? user
              : editUser
              ? editUser?.operatorId && {
                  userId: editUser?.operatorId,
                  userName: editUser?.operatorName,
                }
              : {},
          }
        : {}),
    }),

    [user, isLoginUserIsOperator, editUser, isEdit]
  );

  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(addUserFormSchema),
  });

  const {
    handleSubmit,
    setError,
    formState: { errors },
    reset,
    watch,
    clearErrors,
  } = methods;

  const operator = watch("operator");

  useEffect(() => {
    if (isEdit && editUser) {
      const checkIds = editUser?.userMenus.map(({ menuId }) => menuId);
      setCheckedIds(checkIds);
      reset({ ...initialValues });
    } else {
      reset({ ...initialValues });
    }
  }, [isEdit, editUser]);

  useEffect(() => {
    if ((operator && operator?.id) || operator?.userId) {
      fetchSuperDistributors({ operatorId: operator?.id || operator?.userId });
      fetchRoleBasedMenus({ roleId: rolePermissions.SUB_ADMIN });
    }
  }, [operator]);

  const handleClose = () => {
    reset();
    setCheckedIds([]);
    setUserRoles([]);
    onClose();
  };

  const onSubmit = async (formData) => {
    setIsSubmitted(true);
    if (!checkedIds.length) {
      return setError("afterSubmit", {
        message: "Please provide access to user",
      });
    }
    const { userName, password, numberOfDays, superDistributors } = formData;
    const superDistributorIds = superDistributors.map((item) => item?.userId);
    const bodyData = {
      menuIds: checkedIds,
      userName,
      numberOfDays: +numberOfDays,
      operatorId: operator?.id || operator?.userId,
      password,
      superDistributorIds,
    };
    if (isEdit) {
      bodyData.userId = editUser?.userId;
    }

    try {
      const res = isEdit
        ? await axiosPut(apiRouter.UPDATE_SUB_ADMIN, bodyData)
        : await axiosPost(apiRouter.CREATE_SUB_ADMIN, bodyData);
      const { status, message } = res;
      if (status) {
        toaster(
          message || `Sub admin ${isEdit ? "Updated" : "added "} successfully`,
          "success"
        );
        handleClose();
      } else {
        toaster(message || "Something went wrong", "error");
      }
      setIsSubmitted(false);
    } catch (error) {
      reset();
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  useEffect(() => {
    if (!isMenuLoading && roleMenus && roleMenus.length > 0) {
      setUserRoles(convertData(roleMenus));
    }
  }, [roleMenus, isMenuLoading]);

  const handleCheck = (newCheckedIds) => {
    setCheckedIds(newCheckedIds);
  };

  const getParentsAndGrandParents = (parentItem) => {
    let parentIds = [];
    if (parentItem?.parent) {
      parentIds.push(parentItem?.parent?.id);
      if (parentItem?.parent?.parent) {
        parentIds = parentIds.concat(
          getParentsAndGrandParents(parentItem?.parent)
        );
      }
    }

    return parentIds;
  };

  const getAllChildrenFormParentId = (parentId) => {
    const children = [];

    function findChildren(node) {
      if (node.id === parentId) {
        children.push(...node.children);
      } else if (node.children && node.children.length > 0) {
        node.children.forEach(findChildren);
      }
    }

    userRoles.forEach(findChildren);

    return children;
  };

  let cancelToken;
  const onChangeUsername = async (value) => {
    if (String(value).length === 0) {
      clearErrors("usernameExists");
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
        clearErrors("usernameExists");
        return;
      } else {
        return setError("usernameExists", {
          message: "User already exists",
        });
      }
    } catch (error) {
      clearErrors("usernameExists");
    }
  };

  const debounceSearchOnChange = useCallback(
    debounce(onChangeUsername, 100),
    []
  );

  return (
    <DialogAnimate open={open} onClose={handleClose} maxWidth="sm">
      <DialogHeader onClose={handleClose} color="primary" sx={{ textAlign: "center", backgroundColor: "primary.lighter" }}>
        {isEdit ? "Update " : "Add "} Sub admin
      </DialogHeader>
      <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
        <DialogContent dividers sx={{ py: 1 }}>
          <Grid container spacing={2}>
            {!!errors?.afterSubmit && (
              <Grid item xs={12}>
                <Alert severity="error">{errors.afterSubmit.message}</Alert>
              </Grid>
            )}
            {!!errors?.usernameExists && (
              <Grid item xs={12}>
                <Alert severity="error">{errors.usernameExists.message}</Alert>
              </Grid>
            )}
            {[rolePermissions.ADMIN].includes(user?.roleMask?.roleId) ? (
              <Grid item xs={12}>
                <RHFAutoComplete
                  name="operator"
                  label="Operator"
                  getOptionLabel={(option) => option?.userName || ""}
                  options={operators || []}
                  multiple={false}
                  size="small"
                  defaultValue={[]}
                  isOptionEqualToValue={(option, value) =>
                    option.id === value.id
                  }
                  renderOption={(props, option) => (
                    <ListItem {...props}>{option.userName}</ListItem>
                  )}
                />
              </Grid>
            ) : (
              ""
            )}
            <Grid item xs={12}>
              <RHFTextField
                name="userName"
                label="Username"
                placeholder=""
                size="small"
                onChangeHandler={debounceSearchOnChange}
              />
            </Grid>
            {!isEdit && (
              <Grid item xs={12}>
                <RHFTextField
                  name="password"
                  label="Password"
                  placeholder=""
                  size="small"
                />
              </Grid>
            )}
            <Grid item xs={12}>
              <RHFAutoComplete
                name="superDistributors"
                label="Super Distributors"
                getOptionLabel={(option) => option?.userName || ""}
                options={superDistributorsList || []}
                multiple={true}
                size="small"
                defaultValue={[]}
                isOptionEqualToValue={(option, value) =>
                  option.userId === value.userId
                }
                renderOption={(props, option, { selected }) => (
                  <ListItem {...props}>
                    <Checkbox
                      icon={<CheckBoxOutlineBlank fontSize="small" />}
                      checkedIcon={<CheckBox fontSize="small" />}
                      checked={selected}
                    />
                    {option?.userName}
                  </ListItem>
                )}
              />
            </Grid>
            <Grid item xs={12}>
              <RHFTextField
                name="numberOfDays"
                label="No Of Days"
                placeholder=""
                size="small"
                type="number"
                InputProps={{
                  inputProps: { min: 1, max: 365 },
                }}
              />
            </Grid>
            <Grid item xs={12}>
              {isMenuLoading ? (
                <Loader />
              ) : (
                userRoles &&
                userRoles.length > 0 && (
                  <>
                    <Typography gutterBottom variant="h5" color="primary">
                      Assign - Role
                    </Typography>
                    <Grid item xs={12}>
                      <TreeView
                        defaultCollapseIcon={<ExpandMore />}
                        defaultExpandIcon={<ChevronRight />}
                        defaultEndIcon={<Box sx={{ ml: 1.2 }}></Box>}
                        sx={{ flexGrow: 1, maxWidth: 400, overflowY: "auto" }}
                      >
                        {userRoles.map((item) => (
                          <CheckboxTreeItem
                            key={item.id}
                            item={item}
                            checkedIds={checkedIds}
                            onCheck={handleCheck}
                            getParentsAndGrandParents={
                              getParentsAndGrandParents
                            }
                            getAllChildrenFormParentId={
                              getAllChildrenFormParentId
                            }
                          />
                        ))}
                      </TreeView>
                    </Grid>
                  </>
                )
              )}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button
            variant="outlined"
            onClick={handleClose}
            color="error"
            disabled={isLoading || isMenuLoading}
          >
            Cancel
          </Button>
          <LoadingButton
            variant="contained"
            type="submit"
            loading={isLoading || isMenuLoading}
            disabled={isSubmitted}
          >
            Save
          </LoadingButton>
        </DialogActions>
      </FormProvider>
    </DialogAnimate>
  );
};

export default AddUserForm;
