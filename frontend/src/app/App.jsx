import { useEffect, useMemo, useState } from "react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { RouterProvider } from "react-router";

import router from "./router";
import { createAppTheme, ThemeModeContext } from "./theme";
import { AuthProvider } from "../features/auth/context/AuthContext";
import GuestDataSyncManager from "../features/auth/components/GuestDataSyncManager";

function App() {
  const [mode, setMode] = useState(() => {
    return localStorage.getItem("foodstore-theme") || "light";
  });

  useEffect(() => {
    localStorage.setItem("foodstore-theme", mode);
  }, [mode]);

  const theme = useMemo(() => createAppTheme(mode), [mode]);

  const toggleMode = () => {
    setMode((currentMode) => (currentMode === "light" ? "dark" : "light"));
  };

  return (
    <ThemeModeContext.Provider value={{ mode, toggleMode }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />

        <AuthProvider>
          <GuestDataSyncManager />
          <RouterProvider router={router} />
        </AuthProvider>
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}

export default App;
