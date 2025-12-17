import { Container, Divider, Grid, Paper, Typography } from "@mui/material";
import MUIDataTable from "mui-datatables";
import React from "react";
import Loader from "../../../components/Loader";
import Page from "../../../components/Page";
import useSettings from "../../../hooks/useSettings";
import { GameWiseTurnoverReportForm } from "../../../sections/dashboard/reports";

const GameWiseTurnOverReports = () => {
  const { themeStretch } = useSettings();

  const columns = [
    {
      name: "distributorId",
      label: "Distributor Id",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "playPoints",
      label: "Play Points",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "winPoints",
      label: "Win Points",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "margin",
      label: "Margin",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "endPoints",
      label: "End Points",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "marginPer",
      label: "Margin Percentage",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "game",
      label: "Game",
      options: {
        filter: true,
        sort: true,
      },
    },
  ];

  const options = {
    filter: false,
    draggable: false,
    selectableRows: "none",
    filterType: "dropdown",
    responsive: "scroll",
    rowsPerPage: 10,
    onRowClick: () => {},
    textLabels: {
      body: {
        noMatch: "No Games found",
      },
    },
    downloadOptions: {
      filterOptions: {
        useDisplayedColumnsOnly: true,
      },
    },
  };

  const handleGameWiseTurnOverReport = async () => {
    // setIsGamesLoading(true);
    // try {
    //   const res = await axiosPost(apiRouter.GET_GAME_REPORTS, bodyData);
    //   const { data, status } = res;
    //   setIsGamesLoading(false);
    //   if (status) {
    //     setGames(data);
    //   } else {
    //     setGames([]);
    //   }
    // } catch (error) {
    //   setIsGamesLoading(false);
    //   setGames([]);
    //   toaster(error?.message || "Something went wrong", "error");
    // }
  };

  return (
    <Page title="Game Turnover Report">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Typography gutterBottom variant="h5" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
            Game Turnover Report
          </Typography>
          <Divider />
          <GameWiseTurnoverReportForm
            handleGameWiseTurnOverReport={handleGameWiseTurnOverReport}
          />
        </Paper>
        <Paper elevation={4} sx={{ p: 2, mt: 2 }}>
          <Grid sx={{ mt: 1 }}>
            {false ? (
              <Loader />
            ) : (
              <MUIDataTable
                title="Games"
                data={[]}
                columns={columns}
                options={options}
              />
            )}
          </Grid>
        </Paper>
        {/* )} */}
      </Container>
    </Page>
  );
};

export default GameWiseTurnOverReports;
