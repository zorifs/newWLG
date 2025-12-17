import { Edit } from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import MUIDataTable from "mui-datatables";
import React, { useEffect, useMemo, useState } from "react";
import Loader from "../../../components/Loader";
import Page from "../../../components/Page";
import { CustomRowRenderer } from "../../../components/table";
import {
  USER_STATUS_KEYWORDS,
  rolePermissions,
  userStatusItems,
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useSettings from "../../../hooks/useSettings";
import useToaster from "../../../hooks/useToaster";
import {
  AddOperatorForm,
  BanOrUnBanUserModal,
} from "../../../sections/dashboard/affiliate";
import { axiosGet } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { checkRoleById, getLabelFromValue } from "../../../utils/helper";

const OperatorManagement = () => {
  // States
  const [isViewAll, setIsViewAll] = useState(true);
  const [isAddOperatorOpen, setIsAddOperatorOpen] = useState(false);
  const [editUser, setEditUser] = useState(false);
  const [statusUserData, setStatusUserData] = useState(null);
  const [isBanUserModalOpen, setIsBanUserModalOpen] = useState(false);

  // Hooks
  const { user } = useAuth();
  const { themeStretch } = useSettings();
  const { toaster } = useToaster();

  const isLoggedInUserOperator = checkRoleById(user, rolePermissions.OPERATOR);

  const [operators, isOperatorLoading, fetchOperators] = useMetaData(
    apiRouter.GET_OPERATORS,
    {},
    true
  );

  const [GAME_LIST, isFetchingGameList] = useMetaData(apiRouter.GET_GAMES, {
    active: true,
  });

  const GAME_LIST_B = useMemo(() => {
    if (GAME_LIST && GAME_LIST.length > 0) {
      return GAME_LIST.filter((item) => item.payoutType === "B")?.map(
        (item) => ({ ...item, gameName: item?.displayName })
      );
    } else return [];
  }, [GAME_LIST]);

  const GAME_LIST_A = useMemo(() => {
    if (GAME_LIST && GAME_LIST.length > 0) {
      return GAME_LIST.filter((item) => item.payoutType === "A")?.map(
        (item) => ({ ...item, gameName: item?.displayName })
      );
    } else return [];
  }, [GAME_LIST]);

  const OPERATORS = useMemo(() => {
    if (isViewAll) {
      return operators;
    } else {
      return operators?.filter(
        (item) => item?.userStatus === USER_STATUS_KEYWORDS.ACTIVE
      );
    }
  }, [operators, isViewAll, USER_STATUS_KEYWORDS]);

  useEffect(() => {
    fetchOperators();
  }, []);

  const onEdit = async (rowData) => {
    const selected = OPERATORS?.find((item) => item.userId === rowData[0]);
    if (selected) {
      const bodyData = {
        userId: selected?.id || selected?.userId,
      };
      try {
        const res = await axiosGet(
          apiRouter.GET_USER_DETAILS_BY_USER_ID,
          bodyData
        );
        const { data, status } = res;
        if (status) {
          setEditUser(data);
          setIsAddOperatorOpen(true);
        } else {
          toaster(data?.code || "Something went wrong", "error");
        }
      } catch (error) {
        toaster(error?.message || "Something went wrong", "error");
      }
    }
  };

  const onClickChangeStatus = async (status, rowData) => {
    const selected = OPERATORS?.find((item) => item.userId === rowData[0]);
    setStatusUserData({
      userName: selected?.userName,
      userId: selected?.userId,
      parentId: user?.id,
      isBan: status === "active" ? true : status === "inActive" && false,
      status,
      roleId: selected?.roleId || 3,
    });
    setIsBanUserModalOpen(true);
  };

  const changeStatus = (userId, status) => {
    const user = OPERATORS.find(item => item.userId === userId);
    user.userStatus = status;
  };

  const columns = [
    {
      name: "userId",
      label: "User Id",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "userName",
      label: "User name",
      options: {
        filter: true,
        sort: true,
      },
    },
    {
      name: "userStatus",
      label: "User Status",
      options: {
        filter: true,
        sort: true,
        customBodyRender: (value, { rowData }) => (
          <Chip
            label={
              <Stack direction="row" gap={1} sx={{ alignItems: "center" }}>
                <Typography variant="body2">
                  {value ? getLabelFromValue(userStatusItems, value) : ""}
                </Typography>
                <IconButton
                  onClick={() => onClickChangeStatus(value, rowData)}
                  size="small"
                >
                  <Edit fontSize="small" />
                </IconButton>
              </Stack>
            }
            variant="outlined"
            color="primary"
            sx={{ height: "40px" }}
          />
        ),
      },
    },
    {
      name: "action",
      label: "Action",
      options: {
        filter: false,
        sort: false,
        customBodyRender: (_, { rowData }) => (
          <IconButton onClick={() => onEdit(rowData)}>
            <Edit />
          </IconButton>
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
        noMatch: isOperatorLoading ? <Loader /> : "No Operators found",
      },
    },
    customRowRender: (data, _, rowIndex) => {
      return (
        <CustomRowRenderer
          data={data}
          index={rowIndex}
          isLoading={isOperatorLoading}
        />
      );
    },
    downloadOptions: {
      filterOptions: {
        useDisplayedColumnsOnly: true,
      },
    },
  };

  const handleOpenSuperDistributor = async () => setIsAddOperatorOpen(true);

  const addOrUpdateSuperDistributor = () => fetchOperators();

  const renderAddSuperDistributorDialog = useMemo(
    () => (
      <AddOperatorForm
        open={isAddOperatorOpen}
        onClose={() => {
          setIsAddOperatorOpen(false);
          setEditUser(null);
        }}
        addSuperDistributor={addOrUpdateSuperDistributor}
        user={user}
        isLoading={isFetchingGameList || isOperatorLoading}
        GAME_LIST={GAME_LIST_A}
        GAME_LIST_B={GAME_LIST_B}
        editUser={editUser}
        isEdit={!!editUser}
        operators={isLoggedInUserOperator ? [user] : OPERATORS || []}
        isLoggedInUserOperator={isLoggedInUserOperator}
      />
    ),
    [isAddOperatorOpen, user, editUser, OPERATORS, isOperatorLoading]
  );

  const renderBanUserModal = useMemo(
    () => (
      <BanOrUnBanUserModal
        open={isBanUserModalOpen}
        onClose={() => {
          setIsBanUserModalOpen(false);
          setStatusUserData(null);
        }}
        userData={statusUserData}
        changeStatus={changeStatus}
      />
    ),
    [statusUserData, isBanUserModalOpen]
  );

  return (
    <Page title="Operator Management">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            paddingBottom={1}
          >
            <Typography gutterBottom variant="h6" color="primary">
              Operator Management
            </Typography>
            <Divider />
            <Button
              variant="contained"
              onClick={() => handleOpenSuperDistributor()}
            >
              Add New Operator
            </Button>
          </Box>

          <Divider />
          {renderAddSuperDistributorDialog}
          {isBanUserModalOpen && renderBanUserModal}
        </Paper>
        <Paper elevation={4} sx={{ p: 2, mt: 2 }}>
          <Box sx={{ p: 1 }}>
            <Button onClick={() => setIsViewAll((prev) => !prev)}>
              {isViewAll ? "Hide Inactive Users" : "Show All Users"}
            </Button>
          </Box>
          <Grid sx={{ mt: 1 }}>
            <MUIDataTable
              title="Users"
              data={OPERATORS && OPERATORS.length > 0 ? OPERATORS : []}
              columns={columns}
              options={options}
            />
          </Grid>
        </Paper>
      </Container>
    </Page>
  );
};

export default OperatorManagement;
