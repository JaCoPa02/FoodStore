import { createTheme } from "@mui/material/styles";
import { createContext } from "react";

export const ThemeModeContext = createContext({
  mode: "light",
  toggleMode: () => {},
});

export const createAppTheme = (mode) => {
  const isDark = mode === "dark";

  return createTheme({
    palette: {
      mode,

      primary: {
        main: "#1976D2",
        dark: "#115293",
        light: "#63A4FF",
      },

      secondary: {
        main: "#2E7D32",
      },

      background: {
        default: isDark ? "#0B0E14" : "#F5F8FC",
        paper: isDark ? "#111420" : "#FFFFFF",
      },

      text: {
        primary: isDark ? "#F1F5F9" : "#172033",
        secondary: isDark ? "#A0AEC0" : "#64748B",
      },

      divider: isDark ? "#252B3A" : "#E2E8F0",
    },

    shape: {
      borderRadius: 12,
    },

    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            transition: "background-color 200ms ease, color 200ms ease",
          },
        },
      },

      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 10,
          },
        },
      },
      

      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
      },
    },
  });
};
