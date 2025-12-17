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
  marginOnOptions,
  onlyForMobilePlayOptions,
  rolePermissions,
  userStatusItems,
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useSettings from "../../../hooks/useSettings";
import useToaster from "../../../hooks/useToaster";
import {
  AddSuperDistributorForm,
  BanOrUnBanUserModal,
  SuperDistributorForm,
} from "../../../sections/dashboard/affiliate";
import { axiosGet } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { checkRoleById, getLabelFromValue } from "../../../utils/helper";

const SuperDistributorManagement = () => {
  // States
  const [isViewAll, setIsViewAll] = useState(true);
  const [isAddSuperDistributorOpen, setIsAddSuperDistributorOpen] =
    useState(false);
  const [editUser, setEditUser] = useState(false);
  const [statusUserData, setStatusUserData] = useState(null);
  const [isBanUserModalOpen, setIsBanUserModalOpen] = useState(false);

  // Hooks
  const { user } = useAuth();
  const { themeStretch } = useSettings();
  const { toaster } = useToaster();
  const { status } = user?.status;

  const isLoggedInUserOperator = checkRoleById(user, rolePermissions.OPERATOR);

  const [superDistributors, isLoading, fetchSuperDistributors] = useMetaData(
    apiRouter.GET_SUPER_DISTRIBUTORS,
    {},
    true
  );
  const [operators, isOperatorLoading, fetchOperators] = useMetaData(
    apiRouter.GET_OPERATORS,
    {},
    true
  );

  const ACTIVE_OPERATORS = useMemo(() => {
    if (operators?.length > 0) {
      return operators?.filter(
        (item) => item?.userStatus === USER_STATUS_KEYWORDS.ACTIVE
      );
    }
    return [];
  }, [operators]);

  const [GAME_LIST, _] = useMetaData(apiRouter.GET_GAMES, {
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

  const SUPER_DISTRIBUTOR = useMemo(() => {
    if (isViewAll) {
      return superDistributors;
    } else {
      return superDistributors?.filter(
        (item) => item?.userStatus === USER_STATUS_KEYWORDS.ACTIVE
      );
    }
  }, [superDistributors, isViewAll, USER_STATUS_KEYWORDS]);

  useEffect(() => {
    if (!isLoggedInUserOperator) {
      fetchOperators();
    } else {
      fetchSuperDistributors({ operatorId: user?.id });
    }
  }, [isLoggedInUserOperator]);

  const onEdit = async (rowData) => {
    const selected = SUPER_DISTRIBUTOR?.find((item) => item.userId === rowData[0]);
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
          setIsAddSuperDistributorOpen(true);
        } else {
          toaster(data?.code || "Something went wrong", "error");
        }
      } catch (error) {
        toaster(error?.message || "Something went wrong", "error");
      }
    }
  };

  const onClickChangeStatus = async (status, rowData) => {
    const selected = SUPER_DISTRIBUTOR?.find((item) => item.userId === rowData[0]);
    setStatusUserData({
      userName: selected?.userName,
      userId: selected?.userId,
      parentId: selected?.operatorId,
      isBan: status === "active" ? true : status === "inActive" && false,
      status,
      roleId: selected?.roleId,
    });

    setIsBanUserModalOpen(true);
  };

  const changeStatus = (userId, status) => {
    const user = SUPER_DISTRIBUTOR.find(item => item.userId === userId);
    user.userStatus = status;
  };

  const columns = useMemo(
    () => [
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
        name: "marginOn",
        label: "Margin ON",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) =>
            marginOnOptions?.length > 0 && value !== null ? (
              <Stack direction="row" gap={1} flexWrap="wrap">
                <Chip
                  label={
                    marginOnOptions?.find((item) => value === item.value)?.label
                  }
                  variant="outlined"
                  color="primary"
                />
              </Stack>
            ) : (
              ""
            ),
        },
      },

      {
        name: "margin",
        label: "Margin",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (value ? value.toFixed(2) : value),
        },
      },
      {
        name: "platform",
        label: "Platform",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) =>
            onlyForMobilePlayOptions?.length > 0 && value !== null ? (
              <Stack direction="row" gap={1} flexWrap="wrap">
                <Chip
                  label={onlyForMobilePlayOptions?.find((item) => value === item.value)?.label}
                  variant="outlined"
                  color={value === 2 ? "primary" : value === 1 ? "warning" : "info"}
                  sx={{ borderColor: value === 2 ? "primary.main" : value === 1 ? "warning.main" : "info.main" }}
                />
              </Stack>
            ) : (
              ""
            ),
        },
      },
      {
        name: "operatorName",
        label: "Operator Name",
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
                  {![USER_STATUS_KEYWORDS.INACTIVE].includes(status) ? (
                    <IconButton
                      onClick={() => onClickChangeStatus(value, rowData)}
                      size="small"
                    >
                      <Edit fontSize="small" />
                    </IconButton>
                  ) : null}
                </Stack>
              }
              variant="outlined"
              color={value === "active" ? "primary" : "error"}
              sx={{ borderColor: value === "active" ? "primary.main" : "error.main", }}
            />
          ),
        },
      },
      ...(![USER_STATUS_KEYWORDS.INACTIVE].includes(status)
        ? [
          {
            name: "action",
            label: "Action",
            options: {
              filter: false,
              sort: false,
              download: false,
              customBodyRender: (_, { rowData }) => (
                <IconButton onClick={() => onEdit(rowData)}>
                  <Edit />
                </IconButton>
              ),
            },
          },
        ]
        : []),
    ],
    [user, onEdit, onClickChangeStatus, getLabelFromValue]
  );

  const options = {
    filter: false,
    draggable: false,
    selectableRows: "none",
    filterType: "dropdown",
    responsive: "standard",
    rowsPerPage: 100,
    rowsPerPageOptions: [],
    onRowClick: () => {},
    textLabels: {
      body: {
        noMatch: isLoading ? <Loader /> : "No Super Distributors found",
      },
    },
    customRowRender: (data, _, rowIndex) => {
      return (
        <CustomRowRenderer data={data} index={rowIndex} isLoading={isLoading} />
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
        const columnIndexOfPlatform = columns.findIndex(
          (column) => column.name === "platform"
        );
        const columnIndexOfMarginOn = columns.findIndex(
          (column) => column.name === "marginOn"
        );
        if (modifiedData[columnIndexOfPlatform] !== null) {
          modifiedData[columnIndexOfPlatform] = onlyForMobilePlayOptions?.find(
            (item) => modifiedData[columnIndexOfPlatform] === item.value
          )?.label;
        }
        if (modifiedData[columnIndexOfMarginOn] !== null) {
          modifiedData[columnIndexOfMarginOn] = marginOnOptions?.find(
            (item) => modifiedData[columnIndexOfMarginOn] === item.value
          )?.label;
        }
        return { ...row, data: modifiedData };
      });

      // Added Customize data to csv
      return "\uFEFF" + buildHead(columns) + buildBody(modifiedData);
    },
    setTableProps: () => ({
      padding: "none",
    }),
  };

  const handleOpenSuperDistributor = async () => {
    setIsAddSuperDistributorOpen(true);
  };

  const addOrUpdateSuperDistributor = () => {
    fetchSuperDistributors({ operatorId: user?.id });
  };

  const renderAddSuperDistributorDialog = useMemo(
    () => (
      <AddSuperDistributorForm
        open={isAddSuperDistributorOpen}
        onClose={() => {
          setIsAddSuperDistributorOpen(false);
          setEditUser(null);
        }}
        addSuperDistributor={addOrUpdateSuperDistributor}
        user={user}
        isLoading={isOperatorLoading}
        editUser={editUser}
        isEdit={!!editUser}
        operators={isLoggedInUserOperator ? [user] : ACTIVE_OPERATORS || []}
        isLoggedInUserOperator={isLoggedInUserOperator}
        GAME_LIST={GAME_LIST_A}
        GAME_LIST_B={GAME_LIST_B}
      />
    ),
    [
      isAddSuperDistributorOpen,
      user,
      editUser,
      ACTIVE_OPERATORS,
      isOperatorLoading,
      GAME_LIST_A,
      GAME_LIST_B,
    ]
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

  const onSearch = ({ operator }) => {
    if (operator)
      fetchSuperDistributors({ operatorId: operator?.id || operator?.userId });
  };

  return (
    <Page title="Super Distributor Management">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={12} sx={{ p: 4, bgcolor: "background.default", borderRadius: 3 }}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            paddingBottom={1}
          >
            <Typography gutterBottom variant="h6" color="primary">
              Super Distributor Management
            </Typography>
            {![USER_STATUS_KEYWORDS.INACTIVE].includes(status) ? (
              <Button
                variant="contained"
                onClick={() => handleOpenSuperDistributor()}
              >
                Add New Super Distributor
              </Button>
            ) : null}
          </Box>

          <Divider sx={{ borderColor: "primary.main", height: 2 }} />
          <SuperDistributorForm
            isLoading={isLoading || isOperatorLoading}
            searchDistributor={onSearch}
            user={user}
            operators={isLoggedInUserOperator ? [user] : operators || []}
            isLoggedInUserOperator={isLoggedInUserOperator}
          />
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
              title={<Typography gutterBottom variant="h5" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
                Users
              </Typography>}
              data={
                SUPER_DISTRIBUTOR && SUPER_DISTRIBUTOR.length > 0
                  ? SUPER_DISTRIBUTOR
                  : []
              }
              columns={columns}
              options={options}
            />
          </Grid>
        </Paper>
      </Container>
    </Page>
  );
};

export default SuperDistributorManagement;
