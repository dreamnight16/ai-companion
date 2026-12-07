import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/globals.css";
import "./vendor/dndl/js/dndl.js";

document.documentElement.dataset.product = "dream";
document.documentElement.dataset.expression = "artistic";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

window.DNDL?.init();
