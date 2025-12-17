import { TextField } from "@mui/material";
import { DateTimePicker } from "@mui/x-date-pickers";
import React from "react";
import { Controller, useFormContext } from "react-hook-form";

const RHFDateTimePicker = ({
  name,
  maxDate = "",
  minDate = "",
  inputFormat = "dd/MM/yyyy hh:mm aa",
  ...other
}) => {
  const { control } = useFormContext();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => (
        <DateTimePicker
          {...field}
          value={field.value}
          inputFormat={inputFormat}
          onChange={(newDate) => field.onChange(newDate)}
          maxDate={maxDate}
          minDate={minDate}
          renderInput={(params) => (
            <TextField
              {...params}
              error={!!error}
              helperText={error?.message}
              fullWidth
              {...other}
            />
          )}
          {...other}
        />
      )}
    />
  );
};

export default RHFDateTimePicker;
