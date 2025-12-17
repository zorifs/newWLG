import { Close } from "@mui/icons-material";
import { DialogTitle, IconButton } from "@mui/material";
import React from "react";

const DialogHeader = ({ children, onClose = false, ...other }) => {
  return (
    <DialogTitle sx={{ m: 0, p: 3 }} {...other}>
      {children}
      {onClose ? (
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{
            position: "absolute",
            right: 12,
            top: 12,
            color: (theme) => theme.palette.grey[500],
          }}
        >
          <Close />
        </IconButton>
      ) : null}
    </DialogTitle>
  );
};

export default DialogHeader;
