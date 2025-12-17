import { Edit } from "@mui/icons-material";
import {
  Box,
  Button,
  Container,
  Divider,
  Grid,
  IconButton,
  Paper,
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
} from "../../../constants/metaData";
import useAuth from "../../../hooks/useAuth";
import useMetaData from "../../../hooks/useMetaData";
import useSettings from "../../../hooks/useSettings";
import useToaster from "../../../hooks/useToaster";
import AddUserForm from "../../../sections/dashboard/affiliate/AddUserForm";
import SubAdminSearchForm from "../../../sections/dashboard/affiliate/SubAdminSearchForm";
import { axiosGet } from "../../../services";
import { apiRouter } from "../../../services/apis";
import { checkRoleById } from "../../../utils/helper";

const SubAdmins = () => {
  const [isSubAdminOpen, setIsAddSubAdminOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);

  const { themeStretch } = useSettings();
  const { user } = useAuth();
  const { toaster } = useToaster();
  const isLoginUserIsOperator = checkRoleById(user, rolePermissions.OPERATOR);

  const [operators, isOperatorsLoading, fetchOperators] = useMetaData(
    apiRouter.GET_OPERATORS,
    {},
    true
  );

  const [subAdmins, isSubAdminLoading, fetchSubAdmins] = useMetaData(
    apiRouter.GET_SUB_ADMINS,
    {},
    true
  );

  useEffect(() => {
    if (!isLoginUserIsOperator) {
      fetchOperators();
    } else {
      fetchSubAdmins({ operatorId: user?.id });
    }
  }, [isLoginUserIsOperator]);

  const onEdit = async (rowData) => {
    const selected = subAdmins?.find((item) => item.userId === rowData[0]);
    if (selected) {
      const bodyData = {
        userId: selected?.user?.id || selected?.userId,
      };
      try {
        const res = await axiosGet(apiRouter.GET_SUB_ADMIN, bodyData);
        const { data, status, message } = res;
        if (status) {
          setEditUser(data);
          setIsAddSubAdminOpen(true);
        } else {
          toaster(message || "Something went wrong", "error");
        }
      } catch (error) {
        toaster(error?.message || "Something went wrong", "error");
      }
    }
  };

  const addOrUpdateSubAdmin = () => {};

  const searchSubAdmins = ({ operator }) => {
    fetchSubAdmins({ operatorId: operator?.userId });
  };

  const renderAddOrUpdateDialog = useMemo(
    () => (
      <AddUserForm
        open={isSubAdminOpen}
        onClose={() => {
          setIsAddSubAdminOpen(false);
          setEditUser(null);
        }}
        addOrUpdateSubAdmin={addOrUpdateSubAdmin}
        isEdit={!!editUser}
        editUser={editUser}
        operators={isLoginUserIsOperator ? [user] : operators}
        isLoginUserIsOperator={isLoginUserIsOperator}
      />
    ),
    [isSubAdminOpen, editUser, operators, isLoginUserIsOperator]
  );

  const columns = useMemo(
    () => [
      {
        name: "id",
        label: "User Id",
        options: {
          filter: true,
          sort: true,
        },
      },
      {
        name: "user.userName",
        label: "Name",
        options: {
          filter: true,
          sort: true,
        },
      },
      {
        name: "numberOfDays",
        label: "Number Of Days",
        options: {
          filter: true,
          sort: true,
        },
      },
      ...(![USER_STATUS_KEYWORDS.INACTIVE].includes(user?.status?.status)
        ? [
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
          ]
        : []),
    ],
    [user]
  );

  const options = {
    filter: false,
    draggable: false,
    selectableRows: "none",
    filterType: "dropdown",
    responsive: "scroll",
    rowsPerPage: 10,
    enableNestedDataAccess: ".",
    onRowClick: () => {},
    textLabels: {
      body: {
        noMatch: isSubAdminLoading ? <Loader /> : "No Sub admin found",
      },
    },
    customRowRender: (data, _, rowIndex) => {
      return (
        <CustomRowRenderer
          data={data}
          index={rowIndex}
          isLoading={isSubAdminLoading}
        />
      );
    },
  };

  return (
    <Page title="Sub Admins">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            paddingBottom={1}
          >
            <Typography gutterBottom variant="h6" color="primary">
              Sub Admin
            </Typography>
            {![USER_STATUS_KEYWORDS.INACTIVE].includes(user?.status?.status) ? (
              <Button
                variant="contained"
                onClick={() => setIsAddSubAdminOpen(true)}
              >
                Add New Sub Admin
              </Button>
            ) : null}
            {!isOperatorsLoading && isSubAdminOpen && renderAddOrUpdateDialog}
          </Box>
          <Divider />
          <SubAdminSearchForm
            searchSubAdmins={searchSubAdmins}
            operators={isLoginUserIsOperator ? [user] : operators}
            isLoggedInUserOperator={isLoginUserIsOperator}
            user={user}
            isLoading={isOperatorsLoading}
          />
        </Paper>
        <Paper elevation={4} sx={{ p: 2, mt: 2 }}>
          <Grid sx={{ mt: 1 }}>
            <MUIDataTable
              title="Users"
              data={subAdmins && subAdmins.length > 0 ? subAdmins : []}
              columns={columns}
              options={options}
            />
          </Grid>
        </Paper>
      </Container>
    </Page>
  );
};

export default SubAdmins;
