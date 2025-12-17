import { yupResolver } from "@hookform/resolvers/yup";

import { LoadingButton } from "@mui/lab";
import {
  Button,
  DialogActions,
  DialogContent,
  Grid,
  MenuItem,
} from "@mui/material";
import React, { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import DialogAnimate from "../../../components/animate/DialogAnimate";
import DialogHeader from "../../../components/dialog/DialogHeader";
import {
  FormProvider,
  RHFSelect,
  RHFTextField,
} from "../../../components/hook-form";

import { GAME_STATES, PAYOUT_TYPES } from "../../../constants/metaData";
import useToaster from "../../../hooks/useToaster";
import { axiosPost, axiosPut } from "../../../services";
import { apiRouter } from "../../../services/apis";

const AddCasinoGame = ({
  isLoading = false,
  open,
  onClose,
  editGame = null,
  fetchGameList = () => {},
}) => {
  // States
  const addSuperDistributorFormSchema = yup
    .object({
      displayName: yup
        .string()
        .trim("Enter valid display name")
        .required("Display name is required")
        .min(1, "Display name is too short")
        .max(16, "Display name is too long - should be at most 16 characters")
        .matches(
          /^[A-Za-z][A-Za-z\s]*$/,
          "Display name must only contain letters"
        ),
      gameName: yup
        .string()
        .trim("Enter valid game name")
        .required("Game name is required")
        .min(1, "Game name is too short")
        .max(16, "Game name is too long - should be at most 16 characters")
        .matches(
          /^[A-Za-z][A-Za-z\s]*$/,
          "Game name must only contain letters"
        ),
      extension: yup
        .string()
        .trim("Enter valid extension")
        .required("Extension is required")
        .min(1, "Extension is too short")
        .max(100, "Extension is too long - should be at most 100 characters")
        .matches(/^[A-Za-z.]+$/, "Extension must only contain alphabets and ."),
      payoutType: yup.string().required("Extension is required"),
      gameState: yup
        .boolean()
        .oneOf([true, false], "Extension is required")
        .nullable(),
      minBet: yup
        .string()
        .trim("Enter valid min bet")
        .test("no-leading-zero", "Enter valid min bet", (value) => {
          return !/^0\d+$/.test(value);
        })
        .required("Min bet is required"),
      maxBet: yup
        .string()
        .trim("Enter valid max bet")
        .test("no-leading-zero", "Enter valid max bet", (value) => {
          return !/^0\d+$/.test(value);
        })
        .required("Max bet is required"),
    })
    .required()
    .strict(true);

  const initialValues = useMemo(() => {
    return {
      gameName: editGame?.gameName || "",
      displayName: editGame?.displayName || "",
      extension: editGame?.extension || "",
      payoutType: editGame?.payoutType || "",
      maxBet: editGame?.maxBet !== null ? editGame?.maxBet?.toString() : "",
      minBet: editGame?.minBet !== null ? editGame?.minBet?.toString() : "",
      gameState: editGame ? !!editGame?.gameState : null,
    };
  }, [editGame]);

  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(addSuperDistributorFormSchema),
  });
  const { toaster } = useToaster();
  const { handleSubmit, reset } = methods;

  useEffect(() => {
    if (editGame) {
      reset({ ...initialValues });
    }
  }, [editGame]);

  const onSubmit = async (formData) => {
    try {
      const payLoad = { ...formData };
      if (editGame) payLoad.id = editGame.id;
      const res = editGame
        ? await axiosPut(apiRouter.UPDATE_GAME, payLoad)
        : await axiosPost(apiRouter.CREATE_GAME, payLoad);
      if (res.status) {
        toaster(
          editGame
            ? "Casino game updated successfully"
            : "Casino game added successfully ",
          "success"
        );
        fetchGameList();
        handleClose();
      } else {
        toaster(res?.data?.code || "Something went wrong", "error");
      }
    } catch (error) {
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <DialogAnimate open={open} onClose={handleClose} maxWidth="md">
      <DialogHeader onClose={handleClose}>
        {editGame ? "Update" : "Add"} Casino Game
      </DialogHeader>
      <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
        <DialogContent dividers sx={{ py: 1 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <RHFTextField
                name="displayName"
                label="Display Name"
                placeholder=""
                size="small"
              />
            </Grid>
            <Grid item xs={12}>
              <RHFTextField
                name="gameName"
                label="Game Name"
                placeholder=""
                size="small"
              />
            </Grid>
            <Grid item xs={12}>
              <RHFTextField
                name="extension"
                label="Extension"
                placeholder=""
                size="small"
              />
            </Grid>
            <Grid item xs={12}>
              <RHFSelect name="payoutType" label="Payout Type" size="small">
                {PAYOUT_TYPES?.map((item) => (
                  <MenuItem value={item.value} key={item.value}>
                    {item.label}
                  </MenuItem>
                ))}
              </RHFSelect>
            </Grid>
            <Grid item xs={12}>
              <RHFSelect name="gameState" label="Game State" size="small">
                {GAME_STATES?.map((item) => (
                  <MenuItem value={item.value} key={item.value}>
                    {item.label}
                  </MenuItem>
                ))}
              </RHFSelect>
            </Grid>
            <Grid item xs={12}>
              <RHFTextField
                name="minBet"
                label="Min Bet"
                placeholder=""
                size="small"
                type="number"
                InputProps={{ inputProps: { min: 1, max: 999999 } }}
              />
            </Grid>
            <Grid item xs={12}>
              <RHFTextField
                name="maxBet"
                label="Max Bet"
                placeholder=""
                size="small"
                type="number"
                InputProps={{ inputProps: { min: 1, max: 999999 } }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button
            variant="outlined"
            onClick={handleClose}
            color="error"
            disabled={isLoading}
          >
            Cancel
          </Button>
          <LoadingButton variant="contained" type="submit" loading={isLoading}>
            {editGame ? "Update" : "Add New"}
          </LoadingButton>
        </DialogActions>
      </FormProvider>
    </DialogAnimate>
  );
};

export default AddCasinoGame;
