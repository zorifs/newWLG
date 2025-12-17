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
  AddAgentForm,
  AgentForm,
  BanOrUnBanUserModal,
} from "../../../sections/dashboard/affiliate";
import { axiosGet } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { checkRoleById, getLabelFromValue } from "../../../utils/helper";

const AgentManagement = () => {
  const [isViewAll, setIsViewAll] = useState(true);
  const [editUser, setEditUser] = useState(false);
  const [isAddAgentOpen, setIsAddAgentOpen] = useState(false);
  const [statusUserData, setStatusUserData] = useState(null);
  const [isBanUserModalOpen, setIsBanUserModalOpen] = useState(false);

  const { user } = useAuth();
  const { toaster } = useToaster();
  const { themeStretch } = useSettings();

  const isLoggedInUserSuperDis = checkRoleById(
    user,
    rolePermissions.SUPER_DISTRIBUTOR
  );
  const { status } = user?.status;
  const isLoggedInUserDis = checkRoleById(user, rolePermissions.DISTRIBUTOR);

  const isLoggedInUserOperator = checkRoleById(user, rolePermissions.OPERATOR);

  const [operators, isOperatorLoading, fetchOperators] = useMetaData(
    apiRouter.GET_OPERATORS,
    {},
    true
  );

  const [agents, isAgentsLoading, fetchAgents] = useMetaData(
    apiRouter.GET_AGENTS,
    {},
    true,
    false,
    true
  );

  const AGENTS = useMemo(() => {
    if (isViewAll) {
      return agents;
    } else {
      return agents?.filter(
        (item) => item?.userStatus === USER_STATUS_KEYWORDS.ACTIVE
      );
    }
  }, [agents, isViewAll, USER_STATUS_KEYWORDS]);

  useEffect(() => {
    if (
      !isLoggedInUserOperator &&
      !isLoggedInUserSuperDis &&
      !isLoggedInUserDis
    ) {
      fetchOperators();
    }
    if (isLoggedInUserDis) {
      fetchAgents({ distributorId: user?.id });
    }
  }, [isLoggedInUserOperator, isLoggedInUserSuperDis, isLoggedInUserDis]);

  const onEdit = async (rowData) => {
    const selected = AGENTS?.find((item) => item.userId === rowData[0]);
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
          setIsAddAgentOpen(true);
        } else {
          toaster(data?.code || "Something went wrong", "error");
        }
      } catch (error) {
        toaster(error?.message || "Something went wrong", "error");
      }
    }
  };

  const onClickChangeStatus = async (status, rowData) => {
    const selected = AGENTS?.find((item) => item.userId === rowData[0]);
    setStatusUserData({
      userName: selected?.userName,
      userId: selected?.userId,
      parentId: selected?.distributorId,
      isBan: status === "active" ? true : status === "inActive" && false,
      status,
      roleId: selected?.roleId,
    });

    setIsBanUserModalOpen(true);
  };

  const changeStatus = (userId, status) => {
    const user = AGENTS.find(item => item.userId === userId);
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
                  label={
                    onlyForMobilePlayOptions?.find(
                      (item) => value === item.value
                    )?.label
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
        name: "operatorName",
        label: "Operator Name",
        options: {
          filter: true,
          sort: true,
        },
      },
      {
        name: "superDistributorName",
        label: "Super Distributor Name",
        options: {
          filter: true,
          sort: true,
        },
      },
      {
        name: "distributorName",
        label: "Distributor Name",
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
              color="primary"
              sx={{ height: "40px" }}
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
    responsive: "scroll",
    rowsPerPage: 100,
    rowsPerPageOptions: [],
    onRowClick: () => {},
    textLabels: {
      body: {
        noMatch: isAgentsLoading ? <Loader /> : "No Agents found",
      },
    },
    downloadOptions: {
      filterOptions: {
        useDisplayedColumnsOnly: true,
      },
    },
    customRowRender: (data, _, rowIndex) => {
      return (
        <CustomRowRenderer
          data={data}
          index={rowIndex}
          isLoading={isAgentsLoading}
        />
      );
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
  };

  const onSearch = ({ distributor }) => {
    if (distributor) {
      fetchAgents({ distributorId: distributor?.userId });
    }
  };

  const addOrUpdateAgent = (distributorId) => {
    if (distributorId) {
      fetchAgents({ distributorId });
    }
  };

  const renderAddAgentDialog = useMemo(
    () => (
      <AddAgentForm
        open={isAddAgentOpen}
        onClose={() => {
          setIsAddAgentOpen(false);
          setEditUser(null);
        }}
        addAgent={addOrUpdateAgent}
        isEdit={!!editUser}
        editUser={editUser}
        operators={operators}
        isLoggedInUserOperator={isLoggedInUserOperator}
        isLoggedInUserSuperDis={isLoggedInUserSuperDis}
        isLoggedInUserDis={isLoggedInUserDis}
      />
    ),
    [isAddAgentOpen, editUser, operators, isLoggedInUserOperator]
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
    <Page title="Agent Management">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            paddingBottom={1}
          >
            <Typography gutterBottom variant="h6" color="primary">
              Agent Management
            </Typography>
            <Divider />
            {![USER_STATUS_KEYWORDS.INACTIVE].includes(status) ? (
              <Button
                variant="contained"
                onClick={() => setIsAddAgentOpen(true)}
              >
                Add New Agent
              </Button>
            ) : null}
          </Box>
          <Divider />
          <AgentForm
            isLoading={isOperatorLoading}
            searchAgents={onSearch}
            user={user}
            isLoggedInUserSuperDis={isLoggedInUserSuperDis}
            isLoggedInUserDis={isLoggedInUserDis}
            operators={operators}
            isLoggedInUserOperator={isLoggedInUserOperator}
          />
          {isAddAgentOpen && renderAddAgentDialog}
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
              data={AGENTS && AGENTS.length > 0 ? AGENTS : []}
              columns={columns}
              options={options}
            />
          </Grid>
        </Paper>
      </Container>
    </Page>
  );
};

export default AgentManagement;
