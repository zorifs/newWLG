import { Container, Divider, Paper, Typography } from "@mui/material";
import React from "react";
import Page from "../../../components/Page";
import useSettings from "../../../hooks/useSettings";
import SetFlagForm from "../../../sections/dashboard/playerTreatment/SetFlagForm";
const SetFlag = () => {
  const { themeStretch } = useSettings();

  return (
    <Page title="Player Treatment">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Typography gutterBottom variant="h6" color="primary">
            Player Treatment
          </Typography>
          <Divider />
          <SetFlagForm />
        </Paper>
      </Container>
    </Page>
  );
};

export default SetFlag;