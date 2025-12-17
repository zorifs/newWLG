import { Skeleton, TableCell, TableRow } from "@mui/material";
import React from "react";

const CustomRowRenderer = ({ data, index, isLoading }) => {
  if (isLoading) {
    return (
      <TableRow>
        <TableCell colSpan={data.length}>
          <Skeleton animation="wave" key={index} height={30} />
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
        <TableCell key={dataIndex} sx={{ paddingY: "8px" }}>
          {cellData}
        </TableCell>
      ))}
    </TableRow>
  );
};

export default CustomRowRenderer;
