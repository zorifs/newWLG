import { ChevronRight, ExpandMore } from "@mui/icons-material";

import {
  Alert,
  Box,
  Button,
  Divider,
  Grid,
  Stack,
  Typography,
} from "@mui/material";
import { TreeView } from "@mui/x-tree-view";
import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import CheckboxTreeItem from "../../../components/CheckboxTreeItem";
import { FormProvider, RHFRadioGroup } from "../../../components/hook-form";
import Loader from "../../../components/Loader";
import { roleByItems } from "../../../constants/metaData";
import useMetaData from "../../../hooks/useMetaData";
import useToaster from "../../../hooks/useToaster";
import { axiosPost, axiosPut } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { convertData } from "../../../utils/helper";

const RoleBasedMenuView = () => {
  const [checkedIds, setCheckedIds] = useState([]);
  const [userRoles, setUserRoles] = useState([]);
  const [isUpdate, setIsUpdate] = useState(false);
  const [roleMenus, isMenuLoading, fetchRoleBasedMenus] = useMetaData(
    apiRouter.GET_ROLE_MENUS,
    {},
    true,
    true,
    true
  );
  const [menus, isLoading] = useMetaData(
    apiRouter.GET_MENUS,
    {},
    false,
    false,
    false,
    true
  );
  const initialValues = {
    choseRole: "",
  };
  useEffect(() => {
    if (!isLoading && menus && menus.length > 0) {
      setUserRoles(convertData(menus));
    }
  }, [menus, isLoading]);

  useEffect(() => {
    if (!isMenuLoading && roleMenus && roleMenus.length > 0) {
      const checkIds = roleMenus.map(({ id }) => id);
      if (checkIds && checkIds.length) {
        setIsUpdate(true);
      }
      setCheckedIds(checkIds);
    }
  }, [roleMenus, isMenuLoading]);

  const { toaster } = useToaster();
  const methods = useForm({
    defaultValues: initialValues,
  });

  const {
    watch,
    reset,
    setError,
    formState: { errors },
    clearErrors,
  } = methods;
  const role = watch("chooseRole");
  useEffect(() => {
    if (role) {
      fetchRoleBasedMenus({ roleId: +role });
    }
  }, [role]);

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

  const onClickSave = async () => {
    if (!checkedIds.length) {
      return setError("afterSubmit", {
        message: "Please select menus",
      });
    }
    const bodyData = {
      menuId: checkedIds,
      roleId: +role,
    };
    clearErrors("afterSubmit");
    try {
      const res = isUpdate
        ? await axiosPut(apiRouter.UPDATE_ROLE_MENUS, bodyData)
        : await axiosPost(apiRouter.ADD_ROLE_MENUS, bodyData);
      const { status, message } = res;
      if (status) {
        toaster(message || `Menu Updated successfully`, "success");
        setCheckedIds([]);
        reset();
      } else {
        toaster(message || "Something went wrong", "error");
      }
    } catch (error) {
      reset();
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  const resetData = () => {
    reset();
    setCheckedIds([]);
    setIsUpdate(false);
  };

  return !role ? (
    <FormProvider methods={methods}>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <RHFRadioGroup
            label="Choose Role"
            name="chooseRole"
            options={roleByItems}
            size="small"
          />
        </Grid>
      </Grid>
    </FormProvider>
  ) : isMenuLoading ? (
    <Loader />
  ) : roleMenus ? (
    <>
      <Stack direction="row" gap={2}>
        <Typography gutterBottom variant="h6" sx={{ flexGrow: 1 }}>
          Selected Role :
          {roleByItems?.find((item) => +role === item.value)?.label}
        </Typography>
        <Button variant="contained" onClick={resetData} sx={{ mb: 1 }}>
          Choose Another Role
        </Button>
        <Button
          variant="contained"
          onClick={onClickSave}
          sx={{ mb: 1 }}
          disabled={isMenuLoading || isLoading}
        >
          Save
        </Button>
      </Stack>

      <Divider />
      {!!errors?.afterSubmit && (
        <Grid item xs={12}>
          <Alert severity="error">{errors.afterSubmit.message}</Alert>
        </Grid>
      )}
      {isMenuLoading || isLoading ? (
        <Loader />
      ) : (
        userRoles &&
        userRoles.length > 0 && (
          <>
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
                    getParentsAndGrandParents={getParentsAndGrandParents}
                    getAllChildrenFormParentId={getAllChildrenFormParentId}
                  />
                ))}
              </TreeView>
            </Grid>
          </>
        )
      )}
    </>
  ) : (
    <>
      <Stack direction="row" gap={2}>
        <Typography gutterBottom variant="h6" sx={{ flexGrow: 1 }}>
          Selected Role :
          {roleByItems?.find((item) => +role === item.value)?.label}
        </Typography>
        <Button variant="contained" onClick={resetData} sx={{ mb: 1 }}>
          Choose Another Role
        </Button>
      </Stack>
      <Box
        sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        No data found
      </Box>
    </>
  );
};

export default RoleBasedMenuView;
