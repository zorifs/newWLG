import { Autocomplete, CircularProgress, TextField } from "@mui/material";
import React from "react";
import { Controller, useFormContext } from "react-hook-form";

const RHFAutoComplete = ({
  options = [],
  getOptionLabel,
  defaultValue = null,
  name,
  label,
  multiple = false,
  isLoading = false,
  isOptionEqualToValue = () => {},
  renderOption,
  renderTags = null,
  isDisabled = false,
  isOverride = false,
  onChangeHandler = () => {},
  onChangeAllHandler = () => {},
  rank = 0,
  ...rest
}) => {
  const { control } = useFormContext();
  return renderTags ? (
    <Controller
      control={control}
      render={({
        field: { onChange, value, ref, ...props },
        fieldState: { error },
      }) => (
        <>
          <Autocomplete
            disabled={isDisabled}
            options={options}
            autoComplete
            autoHighlight
            getOptionLabel={getOptionLabel}
            renderInput={(params) => (
              <TextField
                {...params}
                {...rest}
                label={label}
                error={!!error}
                helperText={error?.message || error?.userName?.message}
                disabled={isLoading || isDisabled}
                inputRef={ref}
                InputProps={{
                  ...params.InputProps,
                  endAdornment: (
                    <React.Fragment>
                      {isLoading ? (
                        <CircularProgress color="inherit" size={20} />
                      ) : null}
                      {params.InputProps.endAdornment}
                    </React.Fragment>
                  ),
                }}
              />
            )}
            renderTags={renderTags}
            isOptionEqualToValue={isOptionEqualToValue}
            renderOption={renderOption}
            onChange={(e, data) => {
              onChange(data);
              onChangeHandler(rank);
              if (isOverride) onChangeAllHandler(e, data);
            }}
            multiple={multiple}
            value={value}
            {...props}
          />
        </>
      )}
      onChange={([, data]) => {
        return data;
      }}
      defaultValue={defaultValue}
      name={name}
    />
  ) : (
    <Controller
      control={control}
      render={({
        field: { onChange, value, ref, ...props },
        fieldState: { error },
      }) => (
        <>
          <Autocomplete
            disabled={isDisabled}
            options={options}
            autoComplete
            autoHighlight
            getOptionLabel={getOptionLabel}
            renderInput={(params) => (
              <TextField
                {...params}
                {...rest}
                label={label}
                error={!!error}
                helperText={error?.message || error?.userName?.message}
                disabled={isLoading || isDisabled}
                inputRef={ref}
                InputProps={{
                  ...params.InputProps,
                  endAdornment: (
                    <React.Fragment>
                      {isLoading ? (
                        <CircularProgress color="inherit" size={20} />
                      ) : null}
                      {params.InputProps.endAdornment}
                    </React.Fragment>
                  ),
                }}
              />
            )}
            isOptionEqualToValue={isOptionEqualToValue}
            renderOption={renderOption}
            onChange={(e, data) => {
              onChange(data);
              onChangeHandler(rank);
              if (isOverride) onChangeAllHandler(e, data);
            }}
            multiple={multiple}
            value={value}
            {...props}
          />
        </>
      )}
      onChange={([, data]) => {
        return data;
      }}
      defaultValue={defaultValue}
      name={name}
    />
  );
};

export default RHFAutoComplete;
