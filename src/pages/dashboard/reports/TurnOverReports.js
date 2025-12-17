import {
  Button,
  Container,
  Divider,
  Grid,
  Paper,
  Typography,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import MUIDataTable from "mui-datatables";
import React, { useMemo, useState } from "react";
import Loader from "../../../components/Loader";
import Page from "../../../components/Page";
import { CustomRowRenderer } from "../../../components/table";
import {
  roleNames,
  rolePermissions,
  roleSingleNames,
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useSettings from "../../../hooks/useSettings";
import useToaster from "../../../hooks/useToaster";
import { TurnoverReportForm } from "../../../sections/dashboard/reports";
import { apiRouter } from "../../../services/apis";
import { getSubRoleId } from "../../../utils/helper";

const useStyles = makeStyles(() => ({
  tableBodyCell: {
    "& .MuiTableCell-root": {
      paddingTop: 1,
      paddingBottom: 1,
    },
  }
}));

const TurnOverReports = () => {
  const { user } = useAuth();
  const classes = useStyles();
  // States
  const [config, setConfig] = useState({});
  const [superTableConfig, setSuperTableConfig] = useState({
    role: getSubRoleId(user?.roleMask?.roleId),
    currentUser: null,
  });
  const [subTableConfig, setSubTableConfig] = useState({
    role: null,
  });

  // Hooks
  const { themeStretch } = useSettings();
  const { toaster } = useToaster();
  const [turnOverData, isFetching, fetchTurnOverReport] = useMetaData(
    apiRouter.GET_TURN_OVER_REPORTS,
    {},
    true,
    true
  );

  const getTotal = (data, role) => {
    if (data && data.length > 1) {
      const { betAmount, winAmount, endWorth, margin } = data.reduce(
        (acc, cur) => ({
          betAmount: acc.betAmount + cur.betAmount,
          winAmount: acc.winAmount + cur.winAmount,
          endWorth: acc.endWorth + cur.endWorth,
          margin: acc.margin + cur.margin,
        }),
        { betAmount: 0, winAmount: 0, endWorth: 0, margin: 0 }
      );
      const roleName = {
        [rolePermissions.OPERATOR]: "operatorName",
        [rolePermissions.SUPER_DISTRIBUTOR]: "supDistName",
        [rolePermissions.DISTRIBUTOR]: "distName",
        [rolePermissions.AGENT]: "agentName",
        [rolePermissions.PLAYER]: "playerName",
      }[role];

      const totalData = {
        betAmount: `${betAmount} TOTAL`,
        winAmount: `${winAmount} TOTAL`,
        endWorth: `${endWorth} TOTAL`,
        margin: `${margin} TOTAL`,
        [roleName]: "TOTAL"
      }
      return data.concat(totalData);
    } else {
      return data;
    }
  };

  const SUPER_TABLE_DATA = useMemo(() => {
    let data = [];
    if (turnOverData) {
      if (superTableConfig.role === rolePermissions.OPERATOR)
        data = superTableConfig.currentUser
          ? [superTableConfig.currentUser] : turnOverData?.opList || [];
      else if (superTableConfig.role === rolePermissions.SUPER_DISTRIBUTOR)
        data = superTableConfig.currentUser
          ? [superTableConfig.currentUser] : turnOverData?.supDists || [];
      else if (superTableConfig.role === rolePermissions.DISTRIBUTOR)
        data = superTableConfig.currentUser
          ? [superTableConfig.currentUser] : turnOverData?.dists || [];
      else if (superTableConfig.role === rolePermissions.AGENT)
        data = superTableConfig.currentUser
          ? [superTableConfig.currentUser] : turnOverData?.agents || [];
      else if (superTableConfig.role === rolePermissions.PLAYER)
        data = superTableConfig.currentUser
          ? [superTableConfig.currentUser] : turnOverData?.playerWise || [];
      else data = [];
    } else {
      data = [];
    }
    if (data) {
      data.forEach(item => {
        item.endWorth = item.betAmount - item.winAmount - item.margin;
        item.winPercent = (item.winAmount / item.betAmount) * 100;
      });
      data = getTotal(data, subTableConfig.role) || [];
    }
    return data || [];
  }, [turnOverData, superTableConfig]);


  const SUB_TABLE_DATA = useMemo(() => {
    let data = [];
    if (subTableConfig.role) {
      if (subTableConfig.role === rolePermissions.SUPER_DISTRIBUTOR)
        data = turnOverData?.supDists || [];
      else if (subTableConfig.role === rolePermissions.DISTRIBUTOR)
        data = turnOverData?.dists || [];
      else if (subTableConfig.role === rolePermissions.AGENT)
        data = turnOverData?.agents || [];
      else if (subTableConfig.role === rolePermissions.PLAYER)
        data = turnOverData?.playerWise || [];
      else data = [];
    } else data = [];
    if (data) {
      data.forEach(item => {
        item.endWorth = item.betAmount - item.winAmount - item.margin;
        item.winPercent = (item.winAmount / item.betAmount) * 100;
      });
      data = getTotal(data, subTableConfig.role) || [];
    }

    return data || [];
  }, [turnOverData, subTableConfig, superTableConfig]);

  const getAffiliateId = (user, isChild) => {
    if (isChild) {
      switch (subTableConfig.role) {
        case rolePermissions.SUPER_DISTRIBUTOR:
          return user?.supDistId;
        case rolePermissions.DISTRIBUTOR:
          return user?.distId;
        case rolePermissions.AGENT:
          return user?.agentId;
        case rolePermissions.PLAYER:
          return user?.playerId;
        default:
          break;
      }
    } else {
      switch (superTableConfig.role) {
        case rolePermissions.OPERATOR:
          return user?.operatorId;
        case rolePermissions.SUPER_DISTRIBUTOR:
          return user?.supDistId;
        case rolePermissions.DISTRIBUTOR:
          return user?.distId;
        case rolePermissions.AGENT:
          return user?.agentId;
        case rolePermissions.PLAYER:
          return user?.playerId;
        default:
          break;
      }
    }
  };

  const onClickSuperTableUser = async (index, isChild) => {
    const selected = isChild
      ? SUB_TABLE_DATA?.at(index)
      : SUPER_TABLE_DATA?.at(index);

    if (selected) {
      const affiliateId = getAffiliateId(selected, isChild);
      const res = await fetchTurnOverReport({
        ...config,
        ...(affiliateId ? { affiliateId } : {}),
      });
      setConfig((prev) => ({
        ...prev,
        ...(affiliateId ? { affiliateId } : {}),
      }));

      if (!res.status) {
        return toaster(res?.error?.message || "Something went wrong", "error");
      }
      setSuperTableConfig((prev) => ({
        ...prev,
        currentUser: selected,
        ...(isChild ? { role: getSubRoleId(superTableConfig.role) } : {}),
      }));
      setSubTableConfig((prev) => ({
        ...prev,
        ...(isChild
          ? { role: getSubRoleId(subTableConfig.role) }
          : { role: getSubRoleId(superTableConfig.role) }),
      }));
    }
  };

  // Constants
  const columns = useMemo(
    () => [
      ...([rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
        user?.roleMask?.roleId
      )
        ? [
          {
            name: "operatorName",
            label: "Operator",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value, { rowIndex }) =>
                superTableConfig.role === rolePermissions.OPERATOR &&
                  !superTableConfig.currentUser ? (
                  value === "TOTAL" ?
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: "medium" }}
                    >
                      {value}</Typography> :
                    <Button onClick={() => onClickSuperTableUser(rowIndex)}>
                      {value}
                    </Button>
                ) : (
                  value
                ),
            },
          },
        ]
        : []),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId) &&
        ![rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
          superTableConfig.role
        )
        ? [
          {
            name: "supDistName",
            label: "Super Dist",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value, { rowIndex }) =>
                superTableConfig.role === rolePermissions.SUPER_DISTRIBUTOR &&
                  !superTableConfig.currentUser ? (
                  value === "TOTAL" ?
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: "medium" }}
                    >
                      {value}</Typography> :
                    <Button
                      sx={{ py: 0 }}
                      onClick={() => onClickSuperTableUser(rowIndex)}
                    >
                      {value}
                    </Button>
                ) : (
                  value
                ),
            },
          },
        ]
        : []),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId) &&
        ![
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
        ].includes(superTableConfig.role)
        ? [
          {
            name: "distName",
            label: "Distributor",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value, { rowIndex }) =>
                superTableConfig.role === rolePermissions.DISTRIBUTOR &&
                  !superTableConfig.currentUser ? (
                  value === "TOTAL" ?
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: "medium" }}
                    >
                      {value}</Typography> :
                    <Button sx={{ py: 0 }} onClick={() => onClickSuperTableUser(rowIndex)}>
                      {value}
                    </Button>
                ) : (
                  value
                ),
            },
          },
        ]
        : []),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
      ].includes(user?.roleMask?.roleId) &&
        ![
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
          rolePermissions.DISTRIBUTOR,
        ].includes(superTableConfig.role)
        ? [
          {
            name: "agentName",
            label: "Agent",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value, { rowIndex }) =>
                superTableConfig.role === rolePermissions.AGENT &&
                  !superTableConfig.currentUser ? (
                  value === "TOTAL" ?
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: "medium" }}
                    >
                      {value}</Typography> :
                    <Button sx={{ py: 0 }} onClick={() => onClickSuperTableUser(rowIndex)}>
                      {value}
                    </Button>
                ) : (
                  value
                ),
            },
          },
        ]
        : []),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
      ].includes(user?.roleMask?.roleId) &&
        ![
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
          rolePermissions.DISTRIBUTOR,
          rolePermissions.AGENT,
        ].includes(superTableConfig.role)
        ? [
          {
            name: "playerName",
            label: "Player",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) => (
                value === "TOTAL" ?
                  <Typography variant="body2" sx={{ fontWeight: "medium" }}>
                    {value}
                  </Typography> :
                  value
              ),
            },
          },
        ]
        : []),
      {
        name: "betAmount",
        label: "Play Points",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (
            typeof value === "string" ?
              <Typography variant="body2" sx={{ fontWeight: "medium" }}>
                {parseFloat(value).toFixed(2)}
              </Typography> :
              (value ? value.toFixed(2) : value)
          ),
        },
      },
      {
        name: "winAmount",
        label: "Win Points",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (
            typeof value === "string" ?
              <Typography variant="body2" sx={{ fontWeight: "medium" }}>
                {parseFloat(value).toFixed(2)}
              </Typography> :
              (value ? value.toFixed(2) : value)
          ),
        },
      },
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.PLAYER,
      ].includes(superTableConfig.role)
        ? []
        : [
          {
            name: "margin",
            label: "Margin",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) => (
                typeof value === "string" ?
                  <Typography variant="body2" sx={{ fontWeight: "medium" }}>
                    {parseFloat(value).toFixed(2)}
                  </Typography> :
                  (value ? value.toFixed(2) : value)
              ),
            },
          },
        ]),
      {
        name: "endWorth",
        label: "Net",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (
            <Typography
              variant="body2"
              noWrap
              color={(typeof value === "string" ? parseFloat(value) : value > 0) ? "success.main" : "error.main"}
              sx={typeof value === "string" ? { fontWeight: "medium" } : {}}
            >
              {typeof value === "string" ? parseFloat(value).toFixed(2) : value.toFixed(2)}
            </Typography>
          ),
        },
      },
      {
        name: "winPercent",
        label: "Win %",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (
            !isNaN(value) ? (value.toFixed(2) + "%") : null
          ),
        },
      },
      ...([rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
        superTableConfig.role
      )
        ? [
          {
            name: "supDistCount",
            label: "Super Dist Count",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) =>
                <Typography variant="body2" sx={{ textAlign: "center" }}>
                  {value}
                </Typography>
            },
          },
        ]
        : []),

      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(superTableConfig.role)
        ? [
          {
            name: "distCount",
            label: "Dist Count",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) =>
                <Typography variant="body2" sx={{ textAlign: "center" }}>
                  {value}
                </Typography>
            },
          },
        ]
        : []),

      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
      ].includes(superTableConfig.role)
        ? [
          {
            name: "agCount",
            label: "Agent Count",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) =>
                <Typography variant="body2" sx={{ textAlign: "center" }}>
                  {value}
                </Typography>
            },
          },
        ]
        : []),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
      ].includes(superTableConfig.role)
        ? [
          {
            name: "plCount",
            label: "Player Count",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) =>
                <Typography variant="body2" sx={{ textAlign: "center" }}>
                  {value}
                </Typography>
            },
          },
        ]
        : []),
      ...([
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
      ].includes(superTableConfig.role)
        ? [
          {
            name: "mbSalePer",
            label: "MB Sale %",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (per) => (per ? `${per}%` : per),
            },
          },
          {
            name: "pcSalePer",
            label: "PC Sale %",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (per) => (per ? `${per}%` : per),
            },
          },
        ]
        : []),
    ],
    [user, onClickSuperTableUser, superTableConfig, SUPER_TABLE_DATA]
  );

  const subColumns = useMemo(
    () => [
      ...([rolePermissions.ADMIN].includes(user?.roleMask?.roleId)
        ? [
          {
            name: "operatorName",
            label: "Operator",
            options: {
              filter: true,
              sort: true,
            },
          },
        ]
        : []),
      ...([rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
        user?.roleMask?.roleId
      ) &&
        ![rolePermissions.ADMIN, rolePermissions.OPERATOR].includes(
          subTableConfig.role
        ) && subTableConfig.role === rolePermissions.SUPER_DISTRIBUTOR
        ? [
          {
            name: "supDistName",
            label: "Super Dist",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value, { rowIndex }) =>
                value === "TOTAL" ?
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: "medium" }}
                  >
                    {value}</Typography> : (
                    <Button
                      sx={{ py: 0 }}
                      onClick={() => onClickSuperTableUser(rowIndex, true)}
                    >
                      {value}
                    </Button>
                  )
            },
          },
        ]
        : []),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId) &&
        ![
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
        ].includes(subTableConfig.role) &&
        subTableConfig.role === rolePermissions.DISTRIBUTOR
        ? [
          {
            name: "distName",
            label: "Distributor",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value, { rowIndex }) =>
                value === "TOTAL" ?
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: "medium" }}
                  >
                    {value}</Typography> : (
                    <Button
                      sx={{ py: 0 }}
                      onClick={() => onClickSuperTableUser(rowIndex, true)}
                    >
                      {value}
                    </Button>
                  )
            },
          },
        ]
        : []),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
      ].includes(user?.roleMask?.roleId) &&
        ![
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
          rolePermissions.DISTRIBUTOR,
        ].includes(subTableConfig.role) &&
        subTableConfig.role === rolePermissions.AGENT
        ? [
          {
            name: "agentName",
            label: "Agent",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value, { rowIndex }) =>
                value === "TOTAL" ?
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: "medium" }}
                  >
                    {value}</Typography> : (
                    <Button
                      sx={{ py: 0 }}
                      onClick={() => onClickSuperTableUser(rowIndex, true)}
                    >
                      {value}
                    </Button>
                  )
            },
          },
        ]
        : []),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
      ].includes(user?.roleMask?.roleId) &&
        ![
          rolePermissions.ADMIN,
          rolePermissions.OPERATOR,
          rolePermissions.SUPER_DISTRIBUTOR,
          rolePermissions.DISTRIBUTOR,
          rolePermissions.AGENT,
        ].includes(subTableConfig.role)
        ? [
          {
            name: "playerName",
            label: "Player",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) => (
                value === "TOTAL" ?
                  <Typography variant="body2" sx={{ fontWeight: "medium" }}>
                    {value}
                  </Typography> :
                  value
              ),
            },
          },
        ]
        : []),
      {
        name: "betAmount",
        label: "Play Points",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (
            typeof value === "string" ?
              <Typography variant="body2" sx={{ fontWeight: "medium" }}>
                {parseFloat(value).toFixed(2)}
              </Typography> :
              (value ? value.toFixed(2) : value)
          ),
        },
      },
      {
        name: "winAmount",
        label: "Win Points",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (
            typeof value === "string" ?
              <Typography variant="body2" sx={{ fontWeight: "medium" }}>
                {parseFloat(value).toFixed(2)}
              </Typography> :
              (value ? value.toFixed(2) : value)
          ),
        },
      },
      ...(subTableConfig.role === rolePermissions.PLAYER
        ? []
        : [
          {
            name: "margin",
            label: "Margin",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) => (
                typeof value === "string" ?
                  <Typography variant="body2" sx={{ fontWeight: "medium" }}>
                    {parseFloat(value).toFixed(2)}
                  </Typography> :
                  (value ? value.toFixed(2) : value)
              ),
            },
          },
        ]),
      {
        name: "endWorth",
        label: "Net",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (
            <Typography
              variant="body2"
              noWrap
              color={(typeof value === "string" ? parseFloat(value) : value > 0) ? "success.main" : "error.main"}
              sx={typeof value === "string" ? { fontWeight: "medium" } : {}}
            >
              {typeof value === "string" ? parseFloat(value).toFixed(2) : value.toFixed(2)}
            </Typography>
          ),
        },
      },
      {
        name: "winPercent",
        label: "Win %",
        options: {
          filter: true,
          sort: true,
          customBodyRender: (value) => (
            !isNaN(value) ? (value.toFixed(2) + "%") : null
          ),
        }
      },
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
      ].includes(subTableConfig.role)
        ? [
          {
            name: "distCount",
            label: "Dist Count",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) =>
                <Typography variant="body2" sx={{ textAlign: "center" }}>
                  {value}
                </Typography>
            },
          },
        ]
        : []),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
      ].includes(subTableConfig.role)
        ? [
          {
            name: "agCount",
            label: "Agent Count",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) =>
                <Typography variant="body2" sx={{ textAlign: "center" }}>
                  {value}
                </Typography>
            },
          },
        ]
        : []),
      ...([
        rolePermissions.ADMIN,
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
      ].includes(subTableConfig.role)
        ? [
          {
            name: "plCount",
            label: "Player Count",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (value) =>
                <Typography variant="body2" sx={{ textAlign: "center" }}>
                  {value}
                </Typography>
            },
          },
        ]
        : []),
      ...([
        rolePermissions.OPERATOR,
        rolePermissions.SUPER_DISTRIBUTOR,
        rolePermissions.DISTRIBUTOR,
        rolePermissions.AGENT,
      ].includes(subTableConfig.role)
        ? [
          {
            name: "mbSalePer",
            label: "MB Sale %",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (per) => (per ? `${per}%` : per),
            },
          },
          {
            name: "pcSalePer",
            label: "PC Sale %",
            options: {
              filter: true,
              sort: true,
              customBodyRender: (per) => (per ? `${per}%` : per),
            },
          },
        ]
        : []),
    ],
    [
      user,
      onClickSuperTableUser,
      superTableConfig,
      subTableConfig,
      SUB_TABLE_DATA,
    ]
  );

  const getAffiliateName = (user) => {
    switch (superTableConfig.role) {
      case rolePermissions.OPERATOR:
        return user?.operatorName;
      case rolePermissions.SUPER_DISTRIBUTOR:
        return user?.supDistName;
      case rolePermissions.DISTRIBUTOR:
        return user?.distName;
      case rolePermissions.AGENT:
        return user?.agentName;
      case rolePermissions.PLAYER:
        return user?.username;
      default:
        break;
    }
  };

  const TABLE_TITLE = useMemo(() => {
    let title = roleNames[superTableConfig.role];
    if (superTableConfig.currentUser) {
      title = getAffiliateName(superTableConfig.currentUser)
        ? `${getAffiliateName(superTableConfig.currentUser)} (${roleSingleNames[superTableConfig.role]
        })`
        : roleNames[superTableConfig.role];
    }
    return title;
  }, [roleNames, superTableConfig, getAffiliateName, roleSingleNames]);

  const options = {
    filter: false,
    draggable: false,
    selectableRows: "none",
    filterType: "dropdown",
    rowsPerPage: 100,
    rowsPerPageOptions: [],
    responsive: "standard",
    onRowClick: () => { },
    textLabels: {
      body: {
        noMatch: isFetching ? <Loader /> : "No Data found",
      },
    },
    customRowRender: (data, _, rowIndex) => {
      return (
        <CustomRowRenderer
          data={data}
          index={rowIndex}
          isLoading={isFetching}
        />
      );
    },
    downloadOptions: {
      filterOptions: {
        useDisplayedColumnsOnly: true,
      },
    },
  };

  const getCurrentUser = (role, data) => {
    let currentUser = null;
    if (data) {
      if (role === rolePermissions.OPERATOR)
        currentUser = data?.opList?.at(0) || null;
      else if (role === rolePermissions.SUPER_DISTRIBUTOR)
        currentUser = data?.supDists?.at(0) || null;
      else if (role === rolePermissions.DISTRIBUTOR)
        currentUser = data?.dists?.at(0) || null;
      else if (role === rolePermissions.AGENT)
        currentUser = data?.agents?.at(0) || null;
      else currentUser = null;
    }
    return currentUser;
  };

  // Handlers
  const handleTurnOverReport = async (bodyData, isSelf = false) => {
    try {
      const res = await fetchTurnOverReport(bodyData);
      if (!res.status) {
        return toaster(res?.error?.message || "Something went wrong", "error");
      }
      setConfig((prev) => ({ ...prev, ...bodyData }));
      setSuperTableConfig((prev) => ({
        ...prev,
        role: bodyData?.roleId,
        currentUser: isSelf
          ? getCurrentUser(bodyData?.roleId, res.data)
          : bodyData?.affiliateId && bodyData?.roleId !== 1
            ? getCurrentUser(bodyData?.roleId, res.data)
            : null,
      }));
      setSubTableConfig((prev) => ({
        ...prev,
        role: isSelf
          ? getSubRoleId(bodyData?.roleId)
          : bodyData?.affiliateId && bodyData?.roleId !== 1
            ? getSubRoleId(bodyData?.roleId)
            : null,
      }));
    } catch (error) {
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  return (
    <Page title="Turnover Reports">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Typography gutterBottom variant="h5" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
            Turnover Reports
          </Typography>
          <Divider />
          <TurnoverReportForm handleTurnOverReport={handleTurnOverReport} />
        </Paper>
        <Paper elevation={4} sx={{ p: 2, mt: 2 }}>
          <>
            <Grid sx={{ mt: 1 }}>
              <MUIDataTable
                title={TABLE_TITLE}
                data={
                  SUPER_TABLE_DATA && SUPER_TABLE_DATA.length > 0
                    ? SUPER_TABLE_DATA
                    : []
                }
                columns={columns}
                options={options}
                classes={{
                  root: classes.tableBodyCell,
                }}
              />
            </Grid>
            {subTableConfig?.role ? (
              <Grid sx={{ mt: 1 }}>
                <MUIDataTable
                  title={roleNames[subTableConfig.role]}
                  data={
                    SUB_TABLE_DATA && SUB_TABLE_DATA.length > 0
                      ? SUB_TABLE_DATA
                      : []
                  }
                  columns={subColumns}
                  options={options}
                  classes={{
                    root: classes.tableBodyCell,
                  }}
                />
              </Grid>
            ) : null}
          </>
        </Paper>
      </Container>
    </Page>
  );
};

export default TurnOverReports;
