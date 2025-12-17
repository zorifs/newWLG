import { Box, Container, Divider, Paper, Typography } from "@mui/material";
import React from "react";
import Page from "../../../components/Page";
import useSettings from "../../../hooks/useSettings";
import { RoleBasedMenuView } from "../../../sections/dashboard/menu";
const RoleBasedMenu = () => {
  const { themeStretch } = useSettings();

  return (
    <Page title="Create Player">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            paddingBottom={1}
          >
            <Typography gutterBottom variant="h6" color="primary">
              Role Based Menu
            </Typography>
          </Box>
          <Divider />
        </Paper>
        <Paper elevation={4} sx={{ p: 2, mt: 2 }}>
          <RoleBasedMenuView />
        </Paper>
      </Container>
    </Page>
  );
};

export default RoleBasedMenu;
