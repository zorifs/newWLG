import { yupResolver } from "@hookform/resolvers/yup";
import { LoadingButton } from "@mui/lab";
import {
  Button,
  DialogActions,
  DialogContent,
  Grid,
  MenuItem,
} from "@mui/material";
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import DialogAnimate from "../../../../components/animate/DialogAnimate";
import DialogHeader from "../../../../components/dialog/DialogHeader";
import {
  FormProvider,
  RHFRadioGroup,
  RHFSelect,
  RHFTextField,
} from "../../../../components/hook-form";
import { YesOrNoOptions } from "../../../../constants/metaData";
import useToaster from "../../../../hooks/useToaster";
import { axiosPost, axiosPut } from "../../../../services";

const addOrUpdateFormSchema = yup
  .object({
    newName: yup
      .string()
      .trim("Enter valid new name")
      .required("New name is required"),
    parentName: yup.string().trim("Enter valid parent name"),
  })
  .required()
  .strict();

const AddOrUpdateMenuModal = ({
  open,
  onClose,
  isEdit,
  editData,
  handleAfterAddOrEdit,
  apiRoute,
  menus = [],
}) => {
  const initialValues = {
    newName: "",
  };

  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(addOrUpdateFormSchema),
  });

  const { toaster } = useToaster();
  const {
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting },
  } = methods;

  useEffect(() => {
    if (editData) {
      setValue("newName", editData.name);
      setValue("parentName", editData.parentName);
      setValue("isPage", editData.isPage);
    }
  }, [editData, setValue]);

  const onSubmit = async (formData) => {
    const { newName, parentName, isPage } = formData;
    const body = {
      newName,
      name: editData?.name ? editData?.name : newName,
      isPage,
    };
    if (parentName) {
      body.parentName = parentName;
    }
    try {
      const res = isEdit
        ? await axiosPut(apiRoute, body)
        : await axiosPost(apiRoute, body);
      const { data, status } = res;
      if (status) {
        toaster(
          data?.code || `Menu ${isEdit ? "Updated" : "Added"} successfully`,
          "success"
        );
        await handleAfterAddOrEdit(true);
        await handleClose();
      } else {
        toaster(data?.code || "Something went wrong", "error");
      }
    } catch (error) {
      toaster(error?.message || "Something went wrong", "error");
    }
    // }
    return;
  };
  const handleClose = () => {
    reset();
    onClose();
  };
  return (
    <DialogAnimate open={open} onClose={handleClose} maxWidth="sm">
      <DialogHeader onClose={handleClose}>
        {isEdit ? "Edit Menu" : "Add Menu"}
      </DialogHeader>
      <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
        <DialogContent dividers sx={{ py: 1 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <RHFTextField
                name="newName"
                label="New Name"
                placeholder=""
                size="small"
              />
            </Grid>
            <Grid item xs={12}>
              <RHFSelect name="parentName" label="Parent Name" size="small">
                {menus &&
                  menus?.length > 0 &&
                  menus?.map((item) => (
                    <MenuItem value={item.name} key={item.id}>
                      {item.name}
                    </MenuItem>
                  ))}
              </RHFSelect>
            </Grid>
            <Grid item xs={12}>
              <RHFRadioGroup
                label="Is Page"
                name="isPage"
                options={YesOrNoOptions}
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
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <LoadingButton
            variant="contained"
            type="submit"
            loading={isSubmitting}
          >
            Save
          </LoadingButton>
        </DialogActions>
      </FormProvider>
    </DialogAnimate>
  );
};

export default AddOrUpdateMenuModal;
