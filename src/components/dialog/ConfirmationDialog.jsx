import { LoadingButton } from "@mui/lab";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Slide,
} from "@mui/material";
import React, { forwardRef } from "react";

const Transition = forwardRef((props, ref) => (
  <Slide direction="up" ref={ref} {...props} />
));

const ConfirmationDialog = ({
  isOpen,
  onClose,
  onConfirm,
  displayText,
  titleText,
  isDeleting,
}) => (
  <Dialog
    open={isOpen}
    TransitionComponent={Transition}
    keepMounted
    onClose={onClose}
    aria-describedby="confirmation-dialog"
  >
    <DialogTitle>{titleText}</DialogTitle>
    <DialogContent>
      <DialogContentText id="confirmation-dialog">
        {displayText}
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ p: 0 }}>
      <Button
        variant="outlined"
        onClick={onClose}
        color="error"
        disabled={isDeleting}
      >
        Cancel
      </Button>
      <LoadingButton
        variant="contained"
        type="button"
        loading={isDeleting}
        onClick={onConfirm}
      >
        Confirm
      </LoadingButton>
    </DialogActions>
  </Dialog>
);

export default ConfirmationDialog;
