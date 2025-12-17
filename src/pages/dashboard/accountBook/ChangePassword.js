import { Container, Divider, Paper, Typography } from "@mui/material";
import React from "react";
import Page from "../../../components/Page";
import useSettings from "../../../hooks/useSettings";
import { ChangePasswordForm } from "../../../sections/dashboard/accountBook";


const ChangePassword = () => {
  const { themeStretch } = useSettings();

  return (
    <Page title="Change Password">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={12} sx={{ p: 4, bgcolor: "background.default", borderRadius: 3 }}>
          <Typography gutterBottom variant="h5" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
            Change Password
          </Typography>
          <Divider sx={{ mb: 2, borderColor: "primary.main", height: 2 }} />
          <ChangePasswordForm />
        </Paper>
      </Container>
    </Page>
  );
};

export default ChangePassword;
