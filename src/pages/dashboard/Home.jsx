import {
  Container,
  Divider,
  Grid,
  Paper,
  Skeleton,
  Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import React from "react";

import Loader from "../../components/Loader";
import Page from "../../components/Page";
import useMetaData from "../../hooks/useMetaData";
import useSettings from "../../hooks/useSettings";
import { GameSummary } from "../../sections/dashboard/general";
import AppCurrentDownload from "../../sections/dashboard/general/AppCurrentDownload";
import AppWidgetSummary from "../../sections/dashboard/general/AppWidgetSummary";
import { apiRouter } from "../../services/apis";

const Home = () => {
  const { themeStretch } = useSettings();
  const theme = useTheme();

  const [userInfoByActivity, isUserInfoByActivityLoading] = useMetaData(
    apiRouter.GET_USER_INFO_BY_ACTIVITY,
    {},
    false,
    false
  );

  // const [onlinePlayers, isOnlinePlayerLoading] = useMetaData(
  //   apiRouter.GET_ONLINE_PLAYERS,
  //   {},
  //   false,
  //   true
  // );
  const [onlinePlayersRoomWise, isOnlinePlayersRoomWiseLoading] = useMetaData(
    apiRouter.GET_ONLINE_PLAYERS_BY_ROOM_WISE,
    {},
    false,
    true
  );

  const gameWiseData = onlinePlayersRoomWise?.gamewisePlayersList || {};
  const filteredGameWiseData = Object.entries(gameWiseData)
    .filter(([_, value]) => value.trim() !== "")
    .map(([key, value]) => [key, value.split(",").length]);

  return (
    <Page title="Home">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Typography gutterBottom variant="h5" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor:"primary.lighter",borderRadius:"10px" }}>
            Dashboard
          </Typography>
          <Divider sx={{borderColor:"primary.main", height: 2 }}/>
          <Grid container spacing={3}>
            <Grid item xs={12} md={12}></Grid>
            {isUserInfoByActivityLoading
              ? Array(3)
                  .fill(1)
                  .map((_, index) => (
                    <Grid item xs={12} md={4} key={index}>
                      <Skeleton
                        animation="wave"
                        width={200}
                        height={120}
                      />
                    </Grid>
                  ))
              : userInfoByActivity && (
                  <>
                    <Grid item xs={12} md={4}>
                      <AppWidgetSummary
                        title="Total Players"
                        total={userInfoByActivity?.totalPlayers || 0}
                        chartColor={theme.palette.chart.violet[0]}
                      />
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <AppWidgetSummary
                        title="Active Players"
                        total={userInfoByActivity?.activePlayers || 0}
                        chartColor={theme.palette.chart.green[0]}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <AppWidgetSummary
                        title="In-Active Players"
                        total={userInfoByActivity?.inActivePlayers || 0}
                        chartColor={theme.palette.chart.red[0]}
                      />
                    </Grid>
                  </>
                )}

            <Grid item xs={12} md={8}>
              {isOnlinePlayersRoomWiseLoading ? (
                <Loader />
              ) : (
                onlinePlayersRoomWise && (
                  <GameSummary
                    chartData={[{ data: filteredGameWiseData.map(([_, value]) => value) }]}
                    categories={filteredGameWiseData.map(([key]) => key)}
                    gameWiseData={gameWiseData}
                  />
                )
              )}
            </Grid>

            <Grid item xs={12} md={6} lg={4}>
              {isOnlinePlayersRoomWiseLoading ? (
                <Loader />
              ) : (
                onlinePlayersRoomWise && (
                  <AppCurrentDownload
                    chartData={Object.values(
                      onlinePlayersRoomWise.gamewisePlayersList || {}
                    )}
                  />
                )
              )}
            </Grid>
          </Grid>
        </Paper>
      </Container>
    </Page>
  );
};

export default Home;
