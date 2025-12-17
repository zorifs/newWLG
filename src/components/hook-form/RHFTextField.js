import { TextField } from "@mui/material";
import PropTypes from "prop-types";
// form
import { Controller, useFormContext } from "react-hook-form";
// @mui

// ----------------------------------------------------------------------

RHFTextField.propTypes = {
  name: PropTypes.string,
};

export default function RHFTextField({
  name,
  onBlurHandler = () => {},
  onChangeHandler = () => {},
  ...other
}) {
  const { control } = useFormContext();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => {
        return (
          <TextField
            {...field}
            fullWidth
            onBlur={(e) => {
              field.onBlur(e);
              onBlurHandler(field?.value);
            }}
            onChange={(e) => {
              field.onChange(e);
              if (onChangeHandler) onChangeHandler(e.target.value);
            }}
            error={!!error}
            helperText={error?.message}
            {...other}
          />
        );
      }}
    />
  );
}
