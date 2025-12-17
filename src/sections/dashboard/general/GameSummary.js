import { Box, Card, CardHeader } from "@mui/material";
import merge from "lodash/merge";
import ReactApexChart from "react-apexcharts";
import { BaseOptionChart } from "../../../components/chart";

export default function GameSummary({
  chartData,
  categories,
  gameWiseData = {},
}) {
  const chartOptions = merge(BaseOptionChart(), {
    stroke: {
      show: true,
      width: 2,
      colors: ["transparent"],
    },
    chart: {
      id: "basic-bar",
    },
    xaxis: {
      categories: categories,
    },

    tooltip: {
      custom: ({ _series, _seriesIndex, dataPointIndex, _w }) => {
        const playersData = gameWiseData?.[categories?.[dataPointIndex]];
        const mobilePlayers = [];
        const pcPlayers = [];

        for (const player of playersData.split(",")) {
          const [name, device] = player.split("-");
          (device === "1" ? mobilePlayers : pcPlayers).push(name);
        }

        let tooltipContent = `<div class="apexcharts-tooltip-custom">`;

        tooltipContent += pcPlayers.length > 0 ? `<span style="font-weight: 700;">PC:</span> ${pcPlayers.join(", ")}<br/>` : "";
        tooltipContent += mobilePlayers.length > 0 ? `<span style="font-weight: 700;">Mobile:</span> ${mobilePlayers.join(", ")}` : "";

        return tooltipContent;
      },
    },
  });
  return (
    <Card>
      <CardHeader title="Game Summary" />

      <Box sx={{ mt: 3, mx: 3 }} dir="ltr">
        <ReactApexChart
          type="bar"
          series={chartData}
          options={chartOptions}
          height={364}
        />
      </Box>
    </Card>
  );
}
