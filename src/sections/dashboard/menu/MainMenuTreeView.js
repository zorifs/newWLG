import { Grid } from "@mui/material";
import React from "react";
import AccessManagementTreeView from "./common/AccessManagementTreeView";

const MainMenuTreeView = ({
  menus,
  fetchMenus,
  isRoleBasedMenu = false,
  deleteRoleBaseMenu = () => {},
  rawMenus = [],
}) => {
  const handleAfterEdit = async (data) => {
    if (data) {
      fetchMenus();
    }
  };
  const handleAfterDelete = (data) => {
    if (data) {
      fetchMenus();
    }
  };

  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <Grid item xs={12}>
          <AccessManagementTreeView
            treeData={menus}
            handleAfterEdit={handleAfterEdit}
            handleAfterDelete={handleAfterDelete}
            isRoleBasedMenu={isRoleBasedMenu}
            deleteRoleBaseMenu={deleteRoleBaseMenu}
            rawMenus={rawMenus}
          />
        </Grid>
      </Grid>
    </Grid>
  );
};

export default MainMenuTreeView;
