import {
  Button,
  Container,
  Divider,
  Grid,
  Paper,
  Skeleton,
  Stack,
  TableCell,
  TableRow,
  Typography,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import moment from "moment-mini";
import MUIDataTable from "mui-datatables";
import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import Loader from "../../../../components/Loader";
import Page from "../../../../components/Page";
import useAuth from "../../../../hooks/useAuth";
import useSettings from "../../../../hooks/useSettings";
import useToaster from "../../../../hooks/useToaster";
import { PATH_DASHBOARD } from "../../../../routes/paths";
import { GameHistoryDetails } from "../../../../sections/dashboard/reports";
import GameHistoryReport from "../../../../sections/dashboard/reports/GameHistoryReport";
import { axiosPost } from "../../../../services";
import { apiRouter } from "../../../../services/apis";
const useStyles = makeStyles(() => ({
  tableBodyCell: {
    "& .MuiTableCell-root": {
      paddingTop: 1,
      paddingBottom: 1,
    },
  }
}));

const CustomRowRenderer = ({ data, index, isLoading }) => {
  if (isLoading) {
    return (
      <TableRow>
        <TableCell colSpan={data.length}>
          {Array(10)
            .fill(1)
            .map((_, index) => (
              <Skeleton animation="wave" key={index} height={30} />
            ))}
        </TableCell>
      </TableRow>
    );
  }

  return (
    <TableRow
      sx={{
        backgroundColor:
          index % 2 === 0 ? "primary.lighter" : "background.paper",
        borderTop: 1,
        borderBottom: 1,
        borderColor: "divider",
        "&:last-child td, &:last-child th": { border: 0 },
      }}
      hover
    >
      {data.map((cellData, dataIndex) => (
        <TableCell key={dataIndex} sx={{ paddingY: "1px" }}>
          {cellData}
        </TableCell>
      ))}
    </TableRow>
  );
};

const GameHistory = () => {
  const classes = useStyles();
  const [games, setGames] = useState([]);
  const [isGamesLoading, setIsGamesLoading] = useState(false);
  const { themeStretch } = useSettings();
  const { toaster } = useToaster();
  const [isHandIdSearch, setIsHandIdSearch] = useState(false);
  const [currentFilterData, setCurrentFilterData] = useState(null);
  const [isGameDetailsModalOpen, setIsGameDetailsModalOpen] = useState(false);
  const [gameDetails, setGameDetails] = useState(null);
  const [gameSummary, setGameSummary] = useState(null);
  const [pageNo, setPageNo] = useState(0);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const { user: { roleMask: { roleId } } } = useAuth();
  const useQuery = () => new URLSearchParams(useLocation().search);
  const hasQueryParams = !!useLocation().search;

  const columns = useMemo(
    () => [
      ...(isHandIdSearch
        ? [
          {
            name: "gameRunIdSeq",
            label: "Game RunId Seq",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) => {
                const currentRowData = games?.find((item) => item.gameRunIdSeq === value);
                const isSuspicious = currentRowData?.suspicious;
                return (
                  <Button
                    sx={{
                      py: 0,
                      color: (isSuspicious && roleId === 2) ? "error.main" : "",
                    }}
                    onClick={() => handleOnClickGameRunIdSeq(value)}
                  >
                    {value}
                  </Button>
                );
              },
            },
          },
          {
            name: "userIdFk.userName",
            label: "Username",
            options: {
              filter: true,
              sort: true,
            },
          },
        ]
        : []),
      ...(isHandIdSearch
        ? [
          {
            name: "startWorth",
            label: "Start Points",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) => (value ? value.toFixed(2) : value),
            },
          },
        ]
        : [
          {
            name: "username",
            label: "Username",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) => (
                <Button sx={{ py: 0 }} onClick={() => handleOnClickUserId(value)}>
                  {value}
                </Button>
              ),
            },
          },
        ]),
      {
        name: "betAmount",
        label: "Play Points",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (value ? value.toFixed(2) : value),
        },
      },
      {
        name: "winAmount",
        label: "Win Points",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (value ? value.toFixed(2) : value),
        },
      },
      ...(isHandIdSearch
        ? [
          {
            name: "endWorth",
            label: "End Points",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) => (value ? value.toFixed(2) : value),
            },
          },
        ]
        : [
          {
            name: "endWorth",
            label: "End Points",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) => (
                <Typography
                  variant="body2"
                  noWrap
                  color={value > 0 ? "error.main" : value === 0 ? "" : "success.main"}
                >
                  {(-value)?.toFixed(2)}
                </Typography>
              ),
            },
          },
        ]),
      ...(isHandIdSearch
        ? [
          {
            name: "timestamp",
            label: "Time Stamp",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) =>
                value !== null ? (
                  <Typography variant="body2" noWrap>
                    {moment(value).format("DD/MM/YYYY HH:mm:ss")}
                  </Typography>
                ) : (
                  ""
                ),
            },
          },
        ]
        : []),
    ],
    [isHandIdSearch, games, currentFilterData]
  );

  const query = useQuery();
  const userName = query.get("userName");

  useEffect(() => {
    const affiliateId = query.get("affiliateId");
    const startDate = query.get("startDate");
    const endDate = query.get("endDate");
    const platform = +query.get("platform");
    // const pageNo = +query.get("pageNo");
    const roleId = +query.get("roleId");
    const gameListParam = query.get("gameList");

    const gameList = gameListParam ? gameListParam.split(",").map((item) => +item) : [];

    if (affiliateId) {
      const payload = {
        affiliateId,
        startDate,
        endDate,
        gameList,
        platform,
        // pageNo,
        roleId,
      };
      setSelectedPlayer(affiliateId);
      handleGameReportWithHandId(payload);
    }
  }, []);

  const changePage = async (newPage) => {
    /* const bodyData = {
      ...currentFilterData,
      pageNo: newPage,
    };
    if (selectedPlayer) {
      bodyData.affiliateId = selectedPlayer;
    } */
    setPageNo(newPage);
    /* if (isHandIdSearch) {
      await handleGameReportWithHandId(bodyData);
    } else {
      await handleGameReport(bodyData);
    } */
  };

  const options = useMemo(
    () => ({
      filter: false,
      draggable: false,
      selectableRows: "none",
      // serverSide: true,
      search: true,
      filterType: "dropdown",
      responsive: "standard",
      rowsPerPage: 100,
      page: pageNo,
      enableNestedDataAccess: ".",
      jumpToPage: true,
      onRowClick: () => { },
      textLabels: {
        body: {
          noMatch: isGamesLoading ? <Loader /> : "No Games found",
        },
      },
      count: gameSummary?.totRecordsCount,
      rowsPerPageOptions: [],
      onChangePage: (currentPage) => changePage(currentPage),
      customRowRender: (data, _, rowIndex) => {
        return (
          <CustomRowRenderer
            data={data}
            index={rowIndex}
            isLoading={isGamesLoading}
          />
        );
      },
      downloadOptions: {
        filterOptions: {
          useDisplayedColumnsOnly: true,
        },
      },
    }),
    [
      gameSummary,
      isHandIdSearch,
      currentFilterData,
      games,
      isGamesLoading,
      selectedPlayer,
      pageNo,
      changePage,
      gameDetails,
    ]
  );

  const data = useMemo(
    () => (isGamesLoading ? [{}] : games && games.length > 0 ? games : []),
    [isGamesLoading, games]
  );

  const handleOnClickUserId = async (username) => {
    const selected = games.find(game => game.username === username);
    if (selected) {
      const bodyData = {
        ...currentFilterData,
        affiliateId: selected.userId,
        userName:username
      };
      const queryParams = new URLSearchParams(bodyData).toString();
      const url = `${window.location.origin}${PATH_DASHBOARD.reports.gameHistory}?${queryParams}`;
      window.open(url, "_blank");
    }
  };
  const handleOnClickGameRunIdSeq = async (gameRunIdSeq) => {
    const selected = games.find(game => game.gameRunIdSeq === gameRunIdSeq);;
    if (selected) {
      setGameDetails(selected);
      setIsGameDetailsModalOpen(true);
    }
  };

  const handleGameReport = async (bodyData) => {
    setIsGamesLoading(true);
    const { endDate, gameList, platform, startDate, pageNo, affiliateId } =
      bodyData;
    if (pageNo === 0) {
      setSelectedPlayer(null);
    }
    setPageNo(pageNo);
    setCurrentFilterData({
      startDate,
      endDate,
      gameList,
      platform,
      roleId: 1,
      affiliateId,
    });
    try {
      const res = await axiosPost(apiRouter.GET_GAME_REPORTS_SUMMARY, bodyData);
      const { data, status } = res;
      setIsGamesLoading(false);
      if (status && data.records) {
        setIsHandIdSearch(false);
        setGames(data.records);
        setGameSummary(data.summary);
      } else {
        setGames([]);
        setGameSummary(null);
      }
    } catch (error) {
      setCurrentFilterData(null);
      setIsGamesLoading(false);
      setGames([]);
      setGameSummary(null);
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  const handleGameReportWithHandId = async (bodyData) => {
    setIsGamesLoading(true);
    const {
      endDate,
      gameList,
      platform,
      startDate,
      pageNo,
      roleId,
      pageSize = 5000,
    } = bodyData;

    setPageNo(pageNo);
    setCurrentFilterData({
      startDate,
      endDate,
      gameList,
      platform,
      roleId: roleId ? roleId : 0,
      pageSize: pageSize,
    });
    try {
      const res = await axiosPost(apiRouter.GET_GAME_REPORTS, {
        ...bodyData,
        pageSize: pageSize,
      });
      const { data, status } = res;
      setIsHandIdSearch(true);
      setIsGamesLoading(false);
      if (status && data) {

        (data.records).forEach(record => {
          if (record.winAmount > 0 && record.casinoType.includes("Timer")) {

            const { results: [{ wheelResult, wheel1Result, wheel2Result, wheel3Result }], betDetails } = JSON.parse(record.gameDetails);
            let hasMatchingBetPosition = true;

            let betPositions = Array.from(
              new Set(betDetails?.flatMap(bet => bet.betPosition.trim().split(" ")))
            )
            // TripleWheelTimer
            if (wheel1Result && wheel2Result && wheel3Result) {
              const tripleWheelResult = [`${wheel1Result}${wheel2Result}${wheel3Result}`, `${wheel2Result}${wheel3Result}`, wheel3Result];
              hasMatchingBetPosition = tripleWheelResult.some(item => betPositions.includes(item))
            }
            // Fun Target
            if (wheel1Result && !wheel2Result && !wheel3Result) {
              betPositions = betPositions.map(Number)
              hasMatchingBetPosition = betPositions.includes(+wheel1Result)
            }
            // To Check SpecialAmRouletteTimer and Avoid AndarBaharTimer
            if (wheelResult && !wheelResult.includes("&")) {
              betPositions = betPositions.map(position => position === "00" ? "37" : position);
              hasMatchingBetPosition = betPositions.includes(wheelResult);
            }
            record.suspicious = !hasMatchingBetPosition;
          }
        });

        setGames(data.records);
        setGameSummary(data.summary);
      } else {
        setGames([]);
        setGameSummary(null);
      }
    } catch (error) {
      setIsGamesLoading(false);
      setGames([]);
      setGameSummary(null);
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  const renderGameHistoryDetailModal = useMemo(
    () => (
      <GameHistoryDetails
        selectedGame={gameDetails}
        open={isGameDetailsModalOpen}
        onClose={() => {
          setGameDetails(null);
          setIsGameDetailsModalOpen(false);
        }}
      />
    ),
    [isGameDetailsModalOpen, gameDetails]
  );

  const renderListItem = (label, value, md = 3) => (
    <Grid xs={12} md={md}>
      <Stack direction="row" alignItems="center" spacing={1}>
        <Typography fontWeight="bold" variant="subtitle1">
          {label} :
        </Typography>
        <Typography variant="body2">
          {value !== undefined ? value : "-"}
        </Typography>
      </Stack>
    </Grid>
  );

  return (
    <Page title="Game History">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={12} sx={{ p: 2, bgcolor: "background.default", borderRadius: 3 }}>
          <Typography gutterBottom variant="h5" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
            Game History {hasQueryParams && userName && `- ${userName}`}
          </Typography>
          <Divider sx={{ borderColor: "primary.main", height: 2 }} />
          {!hasQueryParams && (
            <GameHistoryReport
              handleGameReport={handleGameReport}
              handleGameReportWithHandId={handleGameReportWithHandId}
            />)}
        </Paper>
        {isGameDetailsModalOpen && renderGameHistoryDetailModal}
        {isGamesLoading ? (
          <Paper elevation={4} sx={{ p: 2, mt: 1 }}>
            <Grid container rowSpacing={6} mt={0}>
              {Array.from({ length: 4 }).map((_, index) => (
                <Grid key={index} xs={12} md={3}>
                  <Typography>
                    <Skeleton animation="wave" width={200} height={50} />
                  </Typography>
                </Grid>
              ))}
            </Grid>
          </Paper>
        ) : (
          <>
            {gameSummary && (
              <Paper elevation={4} sx={{ px: 3, py: 2, mt: 1 }}>
                <Grid container rowSpacing={6} mt={0}>
                  {renderListItem(
                    "Game Name",
                    gameSummary?.gameNames ? gameSummary?.gameNames : "All",
                    gameSummary?.gameNames ? 6 : 3
                  )}
                  {renderListItem(
                    "Start Date",
                    gameSummary?.startDate
                      ? moment(gameSummary?.startDate).format(
                        "DD/MM/YYYY hh:mm A"
                      )
                      : ""
                  )}
                  {renderListItem(
                    "End Date",
                    gameSummary?.endDate
                      ? moment(gameSummary?.endDate).format(
                        "DD/MM/YYYY hh:mm A"
                      )
                      : ""
                  )}
                  {/* {renderListItem("Total pages", gameSummary?.totalPages)} */}
                  {renderListItem("No of Players", gameSummary?.playersCount)}
                  {renderListItem("No of Hands", gameSummary?.handsCount)}
                  {renderListItem("Play Points", gameSummary?.playPoints)}
                  {renderListItem("Win Points", gameSummary?.winPoints)}
                  {renderListItem("Gain/Loss", (gameSummary?.playPoints - gameSummary?.winPoints).toFixed(2))}
                  {renderListItem("Payout Percentage", gameSummary?.payoutPercentage)}
                </Grid>
              </Paper>
            )}
          </>
        )}
        <>
          <Paper elevation={4} sx={{ p: 2, mt: 2 }}>
            <Grid sx={{ mt: 1 }}>
              <MUIDataTable
                title={<Typography gutterBottom variant="h6" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
                  Game History
                </Typography>}
                data={data}
                columns={columns}
                options={options}
                classes={{
                  root: classes.tableBodyCell,
                }}
              />
            </Grid>
          </Paper>
        </>
      </Container>
    </Page>
  );
};

export default GameHistory;
