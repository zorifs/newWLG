import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import {
  Button,
  DialogActions,
  DialogContent,
  Grid,
  MenuItem,
  Typography,
} from "@mui/material";
import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import DialogAnimate from "../../../components/animate/DialogAnimate";
import DialogHeader from "../../../components/dialog/DialogHeader";
import {
  FormProvider,
  RHFSelect,
  RHFTextField,
} from "../../../components/hook-form";
import {
  USER_STATUS,
  USER_STATUS_KEYWORDS,
  rolePermissions,
} from "../../../constants/metaData";
import useToaster from "../../../hooks/useToaster";
import { axiosPost } from "../../../services";
import { apiRouter } from "../../../services/apis";

const BanUserModal = ({ open, onClose, userData, changeStatus }) => {
  // States
  const [isLoading, setIsLoading] = useState(false);

  // Hook Form Config
  const addSuperDistributorFormSchema = yup
    .object({
      comment: yup
        .string()
        .required("Comment is required")
        .trim("Enter valid comment")
        .min(10, "Comment is too short")
        .max(10000, "Comment is too long - should be at most 10000 characters")
        .matches(
          /^[A-Za-z][A-Za-z\s]*$/,
          "Comment must start with a letter, and only contain letters"
        ),
      status: yup.string().required("Status is required"),
    })
    .required()
    .strict(true);

  const initialValues = useMemo(
    () => ({
      comment: "",
      status: "",
    }),
    [userData]
  );

  // Hooks
  const { toaster } = useToaster();

  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(addSuperDistributorFormSchema),
  });

  const STATUS_OPTIONS = useMemo(() => {
    return USER_STATUS.filter((item) => {
      if (userData?.roleId === rolePermissions.PLAYER) {
        if (userData?.status === USER_STATUS_KEYWORDS.ACTIVE) {
          return ["0"].includes(item.id);
        } else if (userData?.status === USER_STATUS_KEYWORDS.INACTIVE) {
          return ["1"].includes(item.id);
        }
        return !["2", "3"].includes(item.id);
      } else {
        if (userData?.status === USER_STATUS_KEYWORDS.ACTIVE) {
          return ["0", "2"].includes(item.id);
        } else if (userData?.status === USER_STATUS_KEYWORDS.SUSPEND) {
          return ["3"].includes(item.id);
        } else if (userData?.status === USER_STATUS_KEYWORDS.INACTIVE) {
          return ["1"].includes(item.id);
        }
        return false;
      }
    });
  }, [userData, USER_STATUS]);

  // Constants
  const { handleSubmit, reset } = methods;
  const handleClose = () => {
    onClose();
    reset();
  };

  const getStatusEndpoint = (status) => {
    switch (status) {
      case "0":
        return apiRouter.BAN_USER;
      case "1":
        return apiRouter.UN_BAN_USER;
      case "2":
        return apiRouter.SUSPEND_USER;
      case "3":
        return apiRouter.UN_SUSPEND_USER;
      default:
        return null;
    }
  };

  const onSubmit = async ({ comment, status }) => {
    const { userId, parentId } = userData;
    setIsLoading(true);
    try {
      const bodyData = {
        comment,
        userId,
        parentId,
      };
      const res = await axiosPost(getStatusEndpoint(status), bodyData);
      setIsLoading(false);
      if (res?.status) {
        toaster(
          res?.data?.code || `User status updated successfully`,
          "success"
        );
        changeStatus(
          userId,
          ["1", "3"].includes(status)
            ? USER_STATUS_KEYWORDS.ACTIVE
            : status === "0"
            ? USER_STATUS_KEYWORDS.INACTIVE
            : USER_STATUS_KEYWORDS.SUSPEND
        );
        handleClose();
      } else {
        toaster(res?.data?.code || "Something went wrong", "error");
      }
    } catch (error) {
      setIsLoading(false);
      reset();
      toaster(error?.message || "Something went wrong", "error");
    }
  };

  return (
    <DialogAnimate open={open} onClose={handleClose} maxWidth="sm">
      <DialogHeader onClose={handleClose} sx={{ textAlign: "center", backgroundColor: "primary.lighter" }}>Status Management -
      <Typography  variant="span" color="primary" style={{ textTransform: "capitalize" }}> {userData?.userName}</Typography>
      </DialogHeader>
      <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
        <DialogContent dividers sx={{ py: 1 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <RHFSelect name="status" label="Status" size="small">
                {STATUS_OPTIONS?.map((item) => (
                  <MenuItem value={item.id} key={item.value}>
                    {item.label}
                  </MenuItem>
                ))}
              </RHFSelect>
            </Grid>
            <Grid item xs={12}>
              <RHFTextField
                name="comment"
                label="Comment"
                placeholder="Comment"
                size="small"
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
            Save
          </LoadingButton>
        </DialogActions>
      </FormProvider>
    </DialogAnimate>
  );
};

export default BanUserModal;
