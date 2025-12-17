import { Container, Divider, Grid, Paper, Typography } from "@mui/material";
import { makeStyles } from "@mui/styles";
import moment from "moment-mini";
import MUIDataTable from "mui-datatables";
import React, { useState } from "react";
import Loader from "../../../../components/Loader";
import Page from "../../../../components/Page";
import { CustomRowRenderer } from "../../../../components/table";
import useSettings from "../../../../hooks/useSettings";
import useToaster from "../../../../hooks/useToaster";
import { PointFileForm } from "../../../../sections/dashboard/reports";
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

const PointFile = () => {
  const getTotal = (data, key) => {
    if (data && data.length > 0)
      return data?.reduce((acc, item) => acc + (item[key] || 0), 0);
    else return 0;
  };
  const classes = useStyles();
  const { themeStretch } = useSettings();
  const { toaster } = useToaster();
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [transactionsData, setTransactionsData] = useState([]);

  // Calculate the total in and out amounts
  const totalInAmount = getTotal(transactionsData, "inAmount");
  const totalOutAmount = getTotal(transactionsData, "outAmount");
  // Create a separate state for the total row
  const [totalRow, setTotalRow] = useState({
    userName: "Total",
    inAmount: totalInAmount,
    outAmount: totalOutAmount,
    // Add other properties as needed
  });

  const columns = [
    {
      name: "transactionId",
      label: "Transaction Id",
      options: {
        filter: false,
        sort: false,
      },
    },
    {
      name: "userName",
      label: "User Name",
      options: {
        filter: false,
        sort: false,
        customBodyRender: (value, { rowIndex }) => (
          <Typography variant="body2"
            sx={(rowIndex === transactionsData.length) ? { fontWeight: "medium" } : {}}>
            {value}
          </Typography>
        ),
      },
    },
    {
      name: "inAmount",
      label: "In",
      options: {
        filter: false,
        sort: false,
        customBodyRender: (value, { rowIndex }) =>
          value !== null ? (
            <Typography variant="body2" noWrap color={"success.main"}
              sx={(rowIndex === transactionsData.length) ? { fontWeight: "medium" } : {}}>
              {value}
            </Typography>
          ) : (
            ""
          ),
      },
    },
    {
      name: "outAmount",
      label: "Out",
      options: {
        filter: false,
        sort: false,
        customBodyRender: (value, { rowIndex }) =>
          value !== null ? (
            <Typography variant="body2" noWrap color={"error.main"}
              sx={(rowIndex === transactionsData.length) ? { fontWeight: "medium" } : {}}>
              {value}
            </Typography>
          ) : (
            ""
          ),
      },
    },

    {
      name: "processedBy",
      label: "From",
      options: {
        filter: false,
        sort: false,
      },
    },
    {
      name: "processedTo",
      label: "To",
      options: {
        filter: false,
        sort: false,
      },
    },
    {
      name: "userBalance",
      label: "User Balance",
      options: {
        filter: false,
        sort: false,
      },
    },
    {
      name: "transactionTimestamp",
      label: "Transaction Time",
      options: {
        filter: false,
        sort: false,
        customBodyRender: (value) =>
          value !== null ? (
            <Typography variant="body2" noWrap>
              {value ? moment(value).format("DD/MM/YYYY HH:mm:ss") : ""}
            </Typography>
          ) : (
            ""
          ),
      },
    },
  ];

  const options = {
    filter: false,
    draggable: false,
    selectableRows: "none",
    filterType: "dropdown",
    responsive: "standard",
    rowsPerPage: 100,
    rowsPerPageOptions: [],
    onRowClick: () => { },
    textLabels: {
      body: {
        noMatch: isDataLoading ? <Loader /> : "No Data found",
      },
    },
    customRowRender: (data, _, rowIndex) => {
      return (
        <CustomRowRenderer
          data={data}
          index={rowIndex}
          isLoading={isDataLoading}
        />
      );
    },
    downloadOptions: {
      filterOptions: {
        useDisplayedColumnsOnly: true,
      },
    },
  };

  const handlePointFileReport = async (bodyData) => {
    setIsDataLoading(true);

    try {
      const res = await axiosPost(apiRouter.GET_TRANSACTIONS, bodyData);
      const { data, status } = res;
      setIsDataLoading(false);
      if (status) {
        const updatedData =
          data && data.length > 0
            ? data.map((item) => ({
              ...item,
              ...(item?.transactionAmount < 0
                ? { inAmount: -item?.transactionAmount, outAmount: 0,processedBy : item.affiliateName,processedTo : "-" }
                : { inAmount: 0, outAmount: -item?.transactionAmount,processedBy : "-", processedTo : item.affiliateName }),
            }))
            : [];

        setTransactionsData(updatedData);

        // Update the total row
        setTotalRow({
          userName: "Total",
          inAmount: getTotal(updatedData, "inAmount"),
          outAmount: getTotal(updatedData, "outAmount"),
          // Add other properties as needed
        });
      } else {
        setTransactionsData([]);
      }
    } catch (error) {
      setIsDataLoading(false);
      setTransactionsData([]);
      setTotalRow({
        userName: "Total",
        inAmount: 0,
        outAmount: 0,
      });
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  return (
    <Page title="Chips File">
      <Container maxWidth={themeStretch ? false : "xl"}>
        <Paper elevation={4} sx={{ p: 2 }}>
          <Typography gutterBottom variant="h5" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
            Chips File
          </Typography>
          <Divider />
          <PointFileForm handlePointFileReport={handlePointFileReport} />
        </Paper>
        <Paper elevation={4} sx={{ p: 2, mt: 2 }}>
          <Grid sx={{ mt: 1 }}>
            <MUIDataTable
              data={
                transactionsData && transactionsData.length > 0
                  ? transactionsData.concat([totalRow])
                  : []
              }
              columns={columns}
              options={options}
              classes={{
                root: classes.tableBodyCell,
              }}
            />
          </Grid>
        </Paper>
      </Container>
    </Page>
  );
};

export default PointFile;
