import { Edit } from "@mui/icons-material";
import {
  Chip,
  Container,
  Divider,
  Grid,
  IconButton,
  Link,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import moment from "moment-mini";
import MUIDataTable from "mui-datatables";
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import Loader from "../../../components/Loader";
import Page from "../../../components/Page";

import { CustomRowRenderer } from "../../../components/table";
import {
  USER_STATUS_KEYWORDS,
  onlyForMobilePlayOptions,
  rolePermissions,
  roleSingleNames,
  userNewStatusItems,
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useSettings from "../../../hooks/useSettings";
import useToaster from "../../../hooks/useToaster";
import { PATH_DASHBOARD } from "../../../routes/paths";
import { BanOrUnBanUserModal } from "../../../sections/dashboard/affiliate";
import { PlayerSearchForm } from "../../../sections/dashboard/player";
import { axiosPost } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { getLabelFromValue, getParentIdOfUser } from "../../../utils/helper";

const PlayerSearch = () => {
  // States
  const [users, setUsers] = useState([]);
  const [isUserLoading, setIsUserLoading] = useState(false);
  const [statusUserData, setStatusUserData] = useState(null);
  const [isBanUserModalOpen, setIsBanUserModalOpen] = useState(false);
  const [searchedParams, setSearchedParams] = useState(null);

  // Hooks
  const navigate = useNavigate();
  const { themeStretch } = useSettings();
  const { toaster } = useToaster();
  const { user } = useAuth();
  const { status } = user?.status;

  const options = {
    filter: false,
    draggable: false,
    selectableRows: "none",
    filterType: "dropdown",
    responsive: "scroll",
    rowsPerPage: 100,
    onRowClick: () => {},
    downloadOptions: {
      filterOptions: {
        useDisplayedColumnsOnly: true,
      },
    },
    rowsPerPageOptions: [],
    customRowRender: (data, _, rowIndex) => {
      return (
        <CustomRowRenderer
          data={data}
          index={rowIndex}
          isLoading={isUserLoading}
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
        const columnIndexOfOnlineStatus = columns.findIndex(
          (column) => column.name === "onlineStatus"
        );
        if (modifiedData[columnIndexOfPlatform] !== null) {
          modifiedData[columnIndexOfPlatform] = onlyForMobilePlayOptions?.find(
            (item) => modifiedData[columnIndexOfPlatform] === item.value
          )?.label;
        }
        if (modifiedData[columnIndexOfOnlineStatus] !== null) {
          modifiedData[columnIndexOfOnlineStatus] = modifiedData[
            columnIndexOfOnlineStatus
          ]
            ? "Online"
            : "Offline";
        }
        return { ...row, data: modifiedData };
      });

      // Added Customize data to csv
      return "\uFEFF" + buildHead(columns) + buildBody(modifiedData);
    },
    textLabels: {
      body: {
        noMatch: isUserLoading ? <Loader /> : "No Users found",
      },
    },
    setTableProps: () => ({
      padding: "none",
    }),
    customHeadRender: (columnMeta) => {
      return (
        <thead>
          <tr>
            {columnMeta.columns.map((column, index) => (
              <th key={index} style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
      );
    },
  };

  const onTransferPoint = (userId) => {
    if (!userId) return;
    const selected = users?.find((item) => item.userId === userId);
    if (selected) {
      navigate(PATH_DASHBOARD.accountBook.adjustPoints, {
        state: {
          user: { ...selected, roleId: searchedParams?.roleId },
        },
      });
    }
  };

  const playersColumns = useMemo(
    () => [
      {
        name: "userName",
        label: searchedParams
          ? roleSingleNames[searchedParams?.roleId]
          : "Username",
        options: {
          filter: true,
          sort: true,
        },
      },
      ...([rolePermissions.PLAYER].includes(searchedParams?.roleId) &&
        [
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
          rolePermissions.DISTRIBUTOR,
        ].includes(user?.roleMask?.roleId)
        ? [
          {
            name: "agent",
            label: "Agent",
            options: {
              filter: true,
              sort: true,
            },
          },
        ]
        : []),
      ...([rolePermissions.AGENT, rolePermissions.PLAYER].includes(
        searchedParams?.roleId
      ) &&
        [
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
        ].includes(user?.roleMask?.roleId)
        ? [
          {
            name: "distributor",
            label: "Dist",
            options: {
              filter: true,
              sort: true,
            },
          },
        ]
        : []),
      ...([
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
        rolePermissions.PLAYER,
      ].includes(searchedParams?.roleId) &&
        [rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
          user?.roleMask?.roleId
        )
        ? [
          {
            name: "superDistributor",
            label: "Super Dist",
            options: {
              filter: true,
              sort: true,
            },
          },
        ]
        : []),
      ...([
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
        rolePermissions.PLAYER,
      ].includes(searchedParams?.roleId) &&
        [rolePermissions.ADMIN].includes(user?.roleMask?.roleId)
        ? [
          {
            name: "operator",
            label: "Operator",
            options: {
              filter: true,
              sort: true,
            },
          },
        ]
        : []),
      ...([rolePermissions.OPERATOR].includes(searchedParams?.roleId)
        ? [
          {
            name: "supDistCount",
            label: "Sup Dists",
            options: {
              filter: true,
              sort: true,
            },
          },
        ]
        : []),
      ...([
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(searchedParams?.roleId)
        ? [
          {
            name: "distCount",
            label: "Dists",
            options: {
              filter: true,
              sort: true,
            },
          },
        ]
        : []),
      ...([
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
      ].includes(searchedParams?.roleId)
        ? [
          {
            name: "agentsCount",
            label: "Agents",
            options: {
              filter: true,
              sort: true,
            },
          },
        ]
        : []),
      ...([
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
      ].includes(searchedParams?.roleId)
        ? [
          {
            name: "playersCount",
            label: "Players",
            options: {
              filter: true,
              sort: true,
            },
          },
        ]
        : []),
      {
        name: "points",
        label: "Points",
        options: {
          filter: true,
          sort: true,
        },
      },
      ...(![USER_STATUS_KEYWORDS.INACTIVE].includes(status)
        ? [
          {
            name: "userId",
            label: "Action",
            options: {
              filter: false,
              sort: false,
              download: false,
              customBodyRender: (value) =>
                value !== null ? (
                  <Link
                    component="button"
                    variant="body2"
                    onClick={() => onTransferPoint(value)}
                  >
                    Transfer Points
                  </Link>
                ) : (
                  ""
                ),
            },
          },
        ]
        : []),
      ...([rolePermissions.PLAYER].includes(searchedParams?.roleId)
        ? [
          {
            name: "onlineStatus",
            label: "Online Status",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) =>
                value !== null ? (
                  <Stack direction="row" gap={1} flexWrap="wrap">
                    <Chip
                      label={value ? "Online" : "Offline"}
                      variant="outlined"
                      color={value ? "primary" : "error"}
                      sx={{ borderColor: value ? "primary.main" : "error.main" }}
                    />
                  </Stack>
                ) : (
                  ""
                ),
            },
          },
        ]
        : []),
      {
        name: "lastLogin",
        label: "Last Login",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) =>(
            <div style={{ textAlign: "center", verticalAlign: "middle" }}>
              {value !== null ? moment(value).format("DD/MM/YYYY HH:mm:ss") : "-"}
            </div>
          ),
        },
      },
      ...(![rolePermissions.OPERATOR].includes(searchedParams?.roleId)
        ? [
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
        ]
        : []),
      {
        name: "status",
        label: "Status",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value, { rowData }) => (
            <Chip
              label={
                <Stack direction="row" gap={1} sx={{ alignItems: "center" }}>
                  <Typography variant="body2">
                    {value ? getLabelFromValue(userNewStatusItems, value) : ""}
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
    ],
    [searchedParams, rolePermissions, roleSingleNames, users, user]
  );

  const onClickChangeStatus = async (status, selected) => {
    const selectedUser = users?.find((item) => item.userName === selected[0]);
    setStatusUserData({
      userName: selectedUser?.userName,
      userId: selectedUser?.userId,
      parentId: getParentIdOfUser(selectedUser),
      isBan: status === "active" ? true : status === "inActive" && false,
      status,
      roleId: searchedParams?.roleId,
    });
    setIsBanUserModalOpen(true);
  };

  const changeStatus = (userId, status) => {
    const user = users.find(user => user.userId === userId);
    user.status = status;
  };

  const onSearchUsers = async (params, isEmpty = false) => {
    if (isEmpty) return;
    setIsUserLoading(true);
    try {
      setSearchedParams(params);
      const res = await axiosPost(apiRouter.USER_LIST, params);
      const { data, status } = res;
      setIsUserLoading(false);
      if (status) {
        if (data && data.length > 0) {
          setUsers(data);
          toaster(
            data?.code || `${data.length} User(s) fetched Successfully`,
            "success"
          );
        } else setUsers([]);
      } else {
        toaster(data?.code || "Something went wrong", "error");
        setUsers([]);
      }
    } catch (error) {
      setIsUserLoading(false);
      toaster(error?.message || "Something went wrong", "error");
      setUsers([]);
    }
  };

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
    <Page title="Player Search">
      <Container maxWidth={themeStretch ? false : "xl"} >
        <Paper elevation={12} sx={{ p: 4, bgcolor: "background.default", borderRadius: 3 }}>
          <Typography gutterBottom variant="h5" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
            Search User
          </Typography>
          <Divider sx={{ borderColor: "primary.main", height: 2 }} />
          <PlayerSearchForm
            onSearchUsers={onSearchUsers}
            isLoading={isUserLoading}
          />
        </Paper>
        {isBanUserModalOpen && renderBanUserModal}
        <Paper elevation={4} sx={{ p: 2, mt: 2 }}>
          <Grid sx={{ mt: 1 }}>
            {isUserLoading ? (
              <Loader />
            ) : (
              <MUIDataTable
                title={<Typography gutterBottom variant="h5" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
                  Users
                </Typography>}
                data={users && users.length > 0 ? users : []}
                columns={playersColumns}
                options={options}
              />
            )}
          </Grid>
        </Paper>
      </Container>
    </Page>
  );
};

export default PlayerSearch;
