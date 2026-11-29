import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { IbcCustomizer } from "./components/ibc/IbcCustomizer";
import { applyTheme, loadTheme } from "./lib/theme";

applyTheme(loadTheme());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <IbcCustomizer>
        <App />
      </IbcCustomizer>
    </AppErrorBoundary>
  </StrictMode>
);
