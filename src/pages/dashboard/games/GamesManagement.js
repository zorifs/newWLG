import { Delete, Edit } from "@mui/icons-material";
import {
  Box,
  Button,
  Container,
  Divider,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import moment from "moment-mini";
import MUIDataTable from "mui-datatables";
import React, { useMemo, useState } from "react";
import Loader from "../../../components/Loader";
import Page from "../../../components/Page";
import { CustomRowRenderer } from "../../../components/table";
import useMetaData from "../../../hooks/useMetaData";
import useSettings from "../../../hooks/useSettings";
import useToaster from "../../../hooks/useToaster";
import { AddCasinoGame } from "../../../sections/dashboard/games";
import { axiosDelete, axiosGet } from "../../../services";
import { apiRouter } from "../../../services/apis";

const GameManagement = () => {
  // States
  const [isAddGameOpen, setIsAddGameOpen] = useState(false);
  const [editGame, setEditGame] = useState(null);

  // Hooks
  const { themeStretch } = useSettings();
  const { toaster } = useToaster();

  const [GAME_LIST, isFetchingGameList, fetchGameList] = useMetaData(
    apiRouter.GET_GAMES,
    {}
  );

  const onEdit = async (rowIndex) => {
    try {
      const selected = GAME_LIST[rowIndex];
      if (selected) {
        const res = await axiosGet(apiRouter.GET_GAME, { id: selected.id });
        if (res.status && res.data) {
          setEditGame(res.data);
          setIsAddGameOpen(true);
        }
      }
    } catch (error) {}
  };
  const onDelete = async (rowIndex) => {
    try {
      const selected = GAME_LIST[rowIndex];
      if (selected) {
        const res = await axiosDelete(`${apiRouter.DELETE_GAME}`, {
          id: selected.id,
        });
        if (res.status) {
          toaster("Casino game deactivated successfully", "success");
          fetchGameList();
        } else {
          toaster(res?.data?.code || "Something went wrong", "error");
        }
      }
    } catch (error) {
      toaster("Something went wrong", "error");
    }
  };

  const columns = [
    {
      name: "gameId",
      label: "Game Id",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "gameName",
      label: "Game name",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "displayName",
      label: "Display name",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "gameState",
      label: "Game State",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "payoutType",
      label: "Payout Type",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "minBet",
      label: "Min Bet",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "maxBet",
      label: "Max Bet",
      options: {
        filter: true,
        sort: true,
      },
    },

    {
      name: "isActive",
      label: "Is Active?",
      options: {
        filter: true,
        sort: true,
        customBodyRender: (value) => (value ? "Yes" : "No"),
      },
    },
    {
      name: "extension",
      label: "Extension",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "lastModifiedTimestamp",
      label: "Updated At",
      options: {
        filter: true,
        sort: true,
        customBodyRender: (value) =>
          value !== null ? (
            <Typography noWrap>
              {moment(value).format("DD/MM/YYYY HH:mm:ss")}
            </Typography>
          ) : (
            ""
          ),
      },
    },
    {
      name: "action",
      label: "Action",
      options: {
        filter: false,
        sort: false,
        download: false,
        customBodyRender: (_, { rowIndex, rowData }) => (
          <Stack direction="row" spacing={1}>
            <IconButton onClick={() => onEdit(rowIndex)}>
              <Edit />
            </IconButton>
            {rowData && rowData[7] ? (
              <IconButton onClick={() => onDelete(rowIndex)}>
                <Delete />
              </IconButton>
            ) : null}
          </Stack>
        ),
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
        noMatch: isFetchingGameList ? <Loader /> : "No Games found",
      },
    },
    customRowRender: (data, _, rowIndex) => {
      return (
        <CustomRowRenderer
          data={data}
          index={rowIndex}
          isLoading={isFetchingGameList}
        />
      );
    },
    downloadOptions: {
      filterOptions: {
        useDisplayedColumnsOnly: true,
      },
    },
    onDownload: (buildHead, buildBody, columns, data) => {
      // Build Customized CSV body
      const modifiedData = data.map((row) => {
        const modifiedData = [...row?.data];
        const columnIndexOfUpdatedAt = columns.findIndex(
          (column) => column.name === "lastModifiedTimestamp"
        );
        const columnIndexOfIsActive = columns.findIndex(
          (column) => column.name === "isActive"
        );
        if (modifiedData[columnIndexOfUpdatedAt] !== null) {
          modifiedData[columnIndexOfUpdatedAt] = moment(
            modifiedData[columnIndexOfUpdatedAt]
          ).format("DD/MM/YYYY HH:mm:ss");
        }
        if (modifiedData[columnIndexOfIsActive] !== null) {
          modifiedData[columnIndexOfIsActive] = modifiedData[
            columnIndexOfIsActive
          ]
            ? "Yes"
            : "No";
        }
        return { ...row, data: modifiedData };
      });

      // Added Customize data to csv
      return "\uFEFF" + buildHead(columns) + buildBody(modifiedData);
    },
  };
  const onClose = () => {
    setIsAddGameOpen(false);
    setEditGame(null);
  };
  const renderAddCasinoGameDialog = useMemo(
    () => (
      <AddCasinoGame
        open={isAddGameOpen}
        onClose={onClose}
        editGame={editGame}
        fetchGameList={fetchGameList}
      />
    ),
    [isAddGameOpen, onClose, editGame, fetchGameList]
  );

  const onAddNewGame = () => {
    setIsAddGameOpen(true);
  };

  return (
    <Page title="Game Management">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            paddingBottom={1}
          >
            <Typography gutterBottom variant="h6" color="primary">
              Game Management
            </Typography>
            <Divider />
            <Button variant="contained" onClick={onAddNewGame}>
              Add New Game
            </Button>
          </Box>

          <Divider />
          {renderAddCasinoGameDialog}
        </Paper>
        <Paper elevation={4} sx={{ p: 2, mt: 2 }}>
          <Grid sx={{ mt: 1 }}>
            <MUIDataTable
              title="Games"
              data={GAME_LIST && GAME_LIST.length > 0 ? GAME_LIST : []}
              columns={columns}
              options={options}
            />
          </Grid>
        </Paper>
      </Container>
    </Page>
  );
};

export default GameManagement;
