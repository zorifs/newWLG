import {
  Box,
  DialogContent,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import { chunk } from "lodash";
import React from "react";
import DialogAnimate from "../../../components/animate/DialogAnimate";
import {
  StyledTableCell,
  StyledTableRow,
} from "../../../components/dialog/DarkTableHeader";
import DialogHeader from "../../../components/dialog/DialogHeader";
import { gameReportHeadingItems } from "../../../constants/metaData";

const suitsWithImages = (inputString) => {
  const suitMap = {
    "H": `<span style="color: red">♥</span>`,
    "D": `<span style="color: red">♦</span>`,
    "S": `<span style="color: black">♠</span>`,
    "C": `<span style="color: black">♣</span>`,
    "T": 10
  };
  const cleanedInput = inputString?.replace(/\| undefined/g, "").trim();
  return cleanedInput?.replace(/[HDSCT]/g, (match) => suitMap[match] || match);
};

const GameHistoryDetails = ({ selectedGame, open, onClose }) => {
  const gameDetails = JSON.parse(selectedGame.gameDetails);
  let andarBaharResult;
  let scratchResult;
  let wheelResult;

  const results = gameDetails?.results?.[0];
  if (results) {
    if (results.wheelResult?.includes("&")) {
      andarBaharResult = results.wheelResult.split("&");
    }
    if (!isNaN(results.wheelResult)) {
      wheelResult = results.wheelResult === "37" ? "00" : results.wheelResult;
    }
    if (results.wheel1Result) {
      wheelResult = results.wheel1Result
    }

    switch (gameDetails.gameName) {
      // case "Fun Roulette":
      //   wheelResult = results.wheelResult === "37" ? "00" : results.wheelResult;
      //   break;

      case "ScratchCard":
        gameDetails.betDetails.forEach(item => {
          item.betType = ["Jack Ticket", "Queen Ticket", "King Ticket"][item.betPosition];
        });
        scratchResult = gameDetails.results;
        wheelResult = "";
        break;

      case "TripleWheelTimer":
        const { wheel1Result, wheel2Result, wheel3Result } = results;
        wheelResult = `Triple: ${wheel1Result}${wheel2Result}${wheel3Result}, Double: ${wheel2Result}${wheel3Result}, Single: ${wheel3Result}`;
        break;

      default:
        break;
    }

    if (gameDetails.results.length > 1) {
      const [anteResult, warResult] = gameDetails.results;
      anteResult.card1 += " | " + warResult.card1;
      anteResult.card2 += " | " + warResult.card2;
    }
  }

  const andarLastCard = andarBaharResult?.[2]?.split("|").at(-1);
  const baharLastCard = andarBaharResult?.[3]?.split("|").at(-1);

  const getColorForDice = (diceValue) => {
    const colorMap = {
      "White": "grey",
      "Blue": "deepskyblue",
      "Green": "limegreen"
    };
    return colorMap[diceValue] || diceValue;
  };

  const renderBetDetails = (betDetails) => (
    <Grid item xs={12} lg={12}>
      <Stack direction="column" spacing={2}>
        <Typography variant="h6" component="h2" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
          Play Details
        </Typography>
        <TableContainer component={Paper}>
          {wheelResult && <Table>
            <TableHead>
              <TableRow>
                {gameReportHeadingItems.map(({ id, label, align }) => (
                  <StyledTableCell key={id} align={align}>{label}</StyledTableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {betDetails?.map(({ betType, betPosition, betAmount }, index) => (
                <StyledTableRow key={index}>
                  <StyledTableCell align="left">{betPosition}</StyledTableCell>
                  <StyledTableCell align="left">{betAmount}</StyledTableCell>
                  <StyledTableCell align="left">{betType}</StyledTableCell>
                </StyledTableRow>
              ))}
            </TableBody>
          </Table>}
          {!wheelResult && <Table>
            <TableHead>
              <TableRow>
                <StyledTableCell align="left"> Bet Amount </StyledTableCell>
                <StyledTableCell align="left"> Bet Position </StyledTableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {betDetails?.map(({ betType, betPosition, betAmount }, index) => (
                <StyledTableRow key={index}>
                  <StyledTableCell align="left">{betAmount}</StyledTableCell>
                  <StyledTableCell align="left">{gameDetails?.results?.[0]?.dice1 ?
                    <Box
                      width={24}
                      height={24}
                      bgcolor={getColorForDice(betType)}
                      borderRadius={1}
                      margin={1}
                    /> : betType || betPosition}
                  </StyledTableCell>
                </StyledTableRow>
              ))}
            </TableBody>
          </Table>}
        </TableContainer>
      </Stack>
    </Grid>
  );

  const renderSlotListDetails = (slotList) => {
    const groupedData = chunk(slotList, 5);

    return (
      <Grid item xs={12} lg={12}>
        <Stack direction="column" spacing={2}>
          <Typography variant="h6" component="h2" color="primary" sx={{ fontWeight: "bold", textAlign: "center", backgroundColor: "primary.lighter", borderRadius: "10px" }}>
            Slot Details
          </Typography>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                {groupedData.map((group, rowIndex) => (
                  <TableRow key={rowIndex}>
                    {group.map((value, cellIndex) => (
                      <TableCell key={cellIndex}>
                        <img
                          src={`/assets/slot-icons/${value}.png`}
                          alt={value}
                          style={{ width: "50px", height: "50px" }}
                        />
                      </TableCell>
                    ))}
                    {group.length < 5 &&
                      // Fill in empty cells if the group size is less than 5
                      Array.from({ length: 5 - group.length }).map(
                        (_, emptyCellIndex) => (
                          <TableCell
                            key={group.length + emptyCellIndex}
                          ></TableCell>
                        )
                      )}
                  </TableRow>
                ))}
              </TableHead>
            </Table>
          </TableContainer>
        </Stack>
      </Grid>
    );
  };

  const renderListItem = (label, value) => (
    <Grid xs={12} md={6}>
      <Stack direction="row" alignItems="center">
        <Typography fontWeight={"bold"}>{label} :</Typography>
        <Typography pl={2} color="secondary">
          {value !== null ? value : "-"}
        </Typography>
      </Stack>
    </Grid>
  );

  return (
    <DialogAnimate open={open} onClose={onClose} maxWidth="md">
      <DialogHeader onClose={onClose} color="primary" sx={{ textAlign: "center", backgroundColor: "primary.lighter" }}>
        Game Report
      </DialogHeader>
      <DialogContent dividers>
        <Grid container rowSpacing={2}>
          <Grid xs={12} md={6}>
            <Stack direction="row" alignItems="center">
              <Typography fontWeight={"bold"}>Hand Id :</Typography>
              <Typography pl={2} color="secondary">
                #{gameDetails.handId}
              </Typography>
            </Stack>
          </Grid>
          {renderListItem(
            "Game Name",
            selectedGame?.gameName ||
            gameDetails?.gameName ||
            gameDetails?.casinoType
          )}
          {renderListItem("Player Name", gameDetails.playerName)}
          {renderListItem(
            "Play Point",
            gameDetails?.totalBet?.Total
              ? gameDetails?.totalBet?.Total?.toFixed(2)
              : "-"
          )}
          {andarBaharResult && (
            <Grid xs={12} md={12}>
              <Stack direction="row" alignItems="center">
                <Typography fontWeight={"bold"}>Open Card :</Typography>
                <Typography pl={2} color="primary" fontWeight={"bold"} dangerouslySetInnerHTML={{ __html: suitsWithImages(andarBaharResult[1]) }}>
                </Typography>
              </Stack>
              <Stack direction="row" alignItems="center">
                <Typography fontWeight={"bold"}>Andar Cards :</Typography>
                <Typography pl={2} color="primary" fontWeight={"bold"} dangerouslySetInnerHTML={{ __html: suitsWithImages(andarBaharResult[2]) }}>
                </Typography>
              </Stack>
              <Stack direction="row" alignItems="center">
                <Typography fontWeight={"bold"}>Bahar Cards :</Typography>
                <Typography pl={2} color="primary" fontWeight={"bold"} dangerouslySetInnerHTML={{ __html: suitsWithImages(andarBaharResult[3]) }}>
                </Typography>
              </Stack>
              <Stack direction="row" alignItems="center">
                <Typography fontWeight={"bold"}>Game Result :</Typography>
                <Typography pl={2} color="primary" fontWeight={"bold"} dangerouslySetInnerHTML={{ __html: +andarBaharResult[0] ? `Bahar- ${suitsWithImages(baharLastCard)}` : `Andar- ${suitsWithImages(andarLastCard)}` }}>
                </Typography>
              </Stack>
            </Grid>
          )}
          {!Array.isArray(wheelResult) && wheelResult && (
            <Grid xs={12} md={6}>
              <Stack direction="row" alignItems="center">
                <Typography fontWeight={"bold"}>Game Result :</Typography>
                <Typography pl={2} color="primary">
                  {wheelResult}
                </Typography>
              </Stack>
            </Grid>
          )}
          {scratchResult && (
            <Grid xs={12} md={6}>
              <Typography fontWeight={"bold"}>Scratch Result :</Typography>
              <Stack pl={2}>
                {scratchResult.map((result, index) => (
                  <Typography key={index} color="primary">
                    {`Scratch Card-${index + 1} : ${result.wheelResult}, win: ${(result.bonuscode.split("-"))[0]}`}
                  </Typography>
                ))}
              </Stack>
            </Grid>
          )}
          {gameDetails?.results &&
            gameDetails?.results?.length &&
            gameDetails?.results?.[0]?.stage && (
              <Grid xs={12} md={6}>
                <Stack direction="row" alignItems="center">
                  <Typography fontWeight={"bold"}>Dealer Card :</Typography>
                  <Typography pl={2} color="primary" fontWeight={"bold"} dangerouslySetInnerHTML={{ __html: suitsWithImages(gameDetails?.results?.[0]?.card2) }}>
                  </Typography>
                </Stack>
                <Stack direction="row" alignItems="center">
                  <Typography fontWeight={"bold"}>Player Card :</Typography>
                  <Typography pl={2} color="primary" fontWeight={"bold"} dangerouslySetInnerHTML={{ __html: suitsWithImages(gameDetails?.results?.[0]?.card1) }}>
                  </Typography>
                </Stack>
              </Grid>
            )}
          {gameDetails?.results &&
            gameDetails?.results?.length &&
            gameDetails?.results?.[0]?.dice1 && (
              <Grid xs={12} md={6}>
                <Stack direction="row" alignItems="center">
                  <Typography fontWeight={"bold"}>Dice Result :</Typography>
                  <Stack direction="row" spacing={1} pl={2}>
                    {[gameDetails.results[0].dice1, gameDetails.results[0].dice2, gameDetails.results[0].dice3].map((dice, index) => (
                      <Box
                        key={index}
                        width={24}
                        height={24}
                        bgcolor={getColorForDice(dice)}
                        borderRadius={1}
                      />
                    ))}
                  </Stack>
                </Stack>
              </Grid>
            )}
          {(
            <Grid xs={12} md={6}>
              <Stack direction="row">
                <Typography fontWeight="bold">Win Points:</Typography>
                <Typography pl={2} color="secondary">
                  {gameDetails?.winAmount?.toFixed(2) || 0}
                  {gameDetails.results?.[0]?.slotlist && gameDetails.results[1]?.winAmount > 0 && (
                    <Typography color="primary">
                      {`Jackpot : ${parseFloat(gameDetails.results[1].winAmount).toFixed(2)}`}
                    </Typography>
                  )}
                  {gameDetails.winningBets?.map((item, index) => {
                    if (item.linenumber === -1) {
                      if (item.symbol === "S") {
                        return (
                          <Typography key={index} color="primary">
                            {`Scatter win: ${parseFloat(item.winAmount || 0).toFixed(2)}`}
                          </Typography>
                        );
                      } else { return null }
                    } else {
                      return (
                        <Typography key={index} color="primary">
                          {`Won on line ${item.linenumber}: ${parseFloat(item.winAmount || 0).toFixed(2)}`}
                        </Typography>
                      );
                    }
                  })}
                </Typography>
              </Stack>
            </Grid>
          )}
          {gameDetails?.results &&
            gameDetails?.results?.length > 0 &&
            gameDetails?.results?.[0]?.slotlist?.length > 0 && (
              <Grid xs={12} md={12}>
                {renderSlotListDetails(gameDetails?.results?.[0]?.slotlist)}
              </Grid>
            )}
          {gameDetails?.betDetails && gameDetails.betDetails.length > 0 && !gameDetails.results[0]?.slotlist && (
            <Grid item xs={12} lg={12}>
              {renderBetDetails(gameDetails?.betDetails)}
            </Grid>
          )}
        </Grid>
      </DialogContent>
    </DialogAnimate>
  );
};

export default GameHistoryDetails;
