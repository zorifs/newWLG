import { Box, Container, Divider, Paper, Typography } from "@mui/material";
import React, { useEffect } from "react";
import Loader from "../../../components/Loader";
import Page from "../../../components/Page";
import { rolePermissions } from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useSettings from "../../../hooks/useSettings";
import CreatePlayerForm from "../../../sections/dashboard/affiliate/CreatePlayerForm";
import { apiRouter } from "../../../services/apis";
import { checkRoleById } from "../../../utils/helper";

const CreatePlayer = () => {
  const { themeStretch } = useSettings();
  const { user } = useAuth();

  // Constants
  const isLoggedInUserSuperDis = checkRoleById(
    user,
    rolePermissions.SUPER_DISTRIBUTOR
  );
  const isLoggedInUserDis = checkRoleById(user, rolePermissions.DISTRIBUTOR);
  const isLoggedInUserAgent = checkRoleById(user, rolePermissions.AGENT);
  const isLoggedInUserOperator = checkRoleById(user, rolePermissions.OPERATOR);
  const [operators, isOperatorLoading, fetchOperators] = useMetaData(
    apiRouter.GET_OPERATORS,
    {},
    true
  );

  useEffect(() => {
    if (
      !isLoggedInUserOperator &&
      !isLoggedInUserSuperDis &&
      !isLoggedInUserDis &&
      !isLoggedInUserAgent
    ) {
      fetchOperators();
    }
  }, [
    isLoggedInUserOperator,
    isLoggedInUserSuperDis,
    isLoggedInUserDis,
    isLoggedInUserAgent,
  ]);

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
              Create Player
            </Typography>
          </Box>
          <Divider />
          {isOperatorLoading ? (
            <Loader />
          ) : (
            <CreatePlayerForm
              isLoggedInUserDis={isLoggedInUserDis}
              isLoggedInUserSuperDis={isLoggedInUserSuperDis}
              isLoggedInUserAgent={isLoggedInUserAgent}
              isLoggedInUserOperator={isLoggedInUserOperator}
              operators={operators}
            />
          )}
        </Paper>
      </Container>
    </Page>
  );
};

export default CreatePlayer;
