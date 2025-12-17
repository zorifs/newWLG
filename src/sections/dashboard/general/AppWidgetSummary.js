import { Box, Card, Typography } from "@mui/material";
import { useTheme} from "@mui/material/styles";
import PropTypes from "prop-types";
import CountUp from "react-countup";
// @mui
// utils
// import { fNumber } from "../../../utils/formatNumber";
// components

// ----------------------------------------------------------------------

AppWidgetSummary.propTypes = {
  chartColor: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  total: PropTypes.number.isRequired,
};
export default function AppWidgetSummary({ title, total, chartColor }) {
  const theme = useTheme();
  return (
    <Card sx={{
      display: "flex",
      textAlign: "center",
      p: 3,
      boxShadow: "rgba(14, 30, 37, 0.12) 0px 1px 2px 0px, rgba(14, 30, 37, 0.32) 0px 1px 8px 0px",
      border: `${theme.palette.primary.light} 1px outset`
    }}>
      <Box sx={{
        flexGrow: 1,
        boxShadow: "rgba(14, 30, 37, 0.12) 0px 1px 2px 0px, rgba(14, 30, 37, 0.32) 0px 1px 8px 0px",
        borderRadius:"15px",
        border: `${theme.palette.primary.light} 1px outset`
      }}>
        <Typography variant="subtitle2">{title}</Typography>
        <Typography variant="h3" color={chartColor}>
          <CountUp end={total} duration={2.75} separator="," />
        </Typography>
      </Box>
    </Card>
  );
}
