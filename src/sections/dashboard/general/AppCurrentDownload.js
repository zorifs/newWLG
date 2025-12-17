import { Card, CardHeader } from "@mui/material";
import { styled, useTheme } from "@mui/material/styles";
import merge from "lodash/merge";
import ReactApexChart from "react-apexcharts";
// @mui
// utils
import { BaseOptionChart } from "../../../components/chart";
import { fNumber } from "../../../utils/formatNumber";
//

// ----------------------------------------------------------------------

const CHART_HEIGHT = 392;
const LEGEND_HEIGHT = 72;

const ChartWrapperStyle = styled("div")(({ theme }) => ({
  height: CHART_HEIGHT,
  marginTop: theme.spacing(5),
  "& .apexcharts-canvas svg": { height: CHART_HEIGHT },
  "& .apexcharts-canvas svg,.apexcharts-canvas foreignObject": {
    overflow: "visible",
  },
  "& .apexcharts-legend": {
    height: LEGEND_HEIGHT,
    alignContent: "center",
    position: "relative !important",
    borderTop: `solid 1px ${theme.palette.divider}`,
    top: `calc(${CHART_HEIGHT - LEGEND_HEIGHT}px) !important`,
  },
}));

// ----------------------------------------------------------------------

export default function AppCurrentDownload({ chartData }) {
  const theme = useTheme();

  const chartOptions = merge(BaseOptionChart(), {
    colors: [
      theme.palette.primary.lighter,
      theme.palette.primary.light,
      theme.palette.primary.main,
      theme.palette.primary.dark,
    ],
    labels: ["PC/Window", "Mob/Android"],
    stroke: { colors: [theme.palette.background.paper] },
    legend: { floating: true, horizontalAlign: "center" },
    tooltip: {
      fillSeriesColor: false,
      y: {
        formatter: (seriesName) => fNumber(seriesName),
        title: {
          formatter: (seriesName) => `${seriesName}`,
        },
      },
    },
    plotOptions: {
      pie: {
        donut: {
          size: "90%",
          labels: {
            value: {
              formatter: (val) => fNumber(val),
            },
            total: {
              formatter: (w) => {
                const sum = w.globals.seriesTotals.reduce((a, b) => a + b, 0);
                return fNumber(sum);
              },
            },
          },
        },
      },
    },
  });

  let PCCount = 0;
  let mobileCount = 0;
  const playerList = [];
  for (const [_, players] of Object.entries(chartData)) {
    if (players) {
      playerList.push(...players.split(","));
    }
  }
  playerList?.forEach(player => {
    player.slice(-1) === "0" ? PCCount++ : mobileCount++;
  });

  return (
    <Card>
      <CardHeader title="Online Players" />
      <ChartWrapperStyle dir="ltr">
        <ReactApexChart
          type="donut"
          series={[PCCount,mobileCount]}
          options={chartOptions}
          height={280}
        />
      </ChartWrapperStyle>
    </Card>
  );
}
