import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "@fontsource-variable/outfit";
import "./store.css";
import "./home.css";
import App from "./App.jsx";
import { lazy, Suspense } from "react";
export const Page =
  location.pathname === "/admin"
    ? lazy(() => import("./Admin"))
    : location.pathname === "/pedido"
      ? lazy(() => import("./components/Orders").then((m) => ({ default: m.Tracking })))
      : App;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Suspense fallback="Cargando…">
      <Page />
    </Suspense>
  </StrictMode>,
);
