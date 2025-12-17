// ----------------------------------------------------------------------

export default function Menu(theme) {
  return {
    MuiMenuItem: {
      styleOverrides: {
        root: {
          "&.Mui-selected": {
            backgroundColor: theme.palette.primary.lighter,
            color: theme.palette.primary.main,
            "&:hover": {
              backgroundColor: theme.palette.primary.lighter,
            },
          },
        },
      },
    },
  };
}
