import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

const REQUIRED_CONFIG_KEYS = [
  "ASTERISK_SERVER_IP",
  "ASTERISK_WS_PORT",
  "SIP_PASSWORD",
] as const;

const config = window.AERODIAL_CONFIG;
if (!config || typeof config !== "object") {
  throw new Error(
    "AERODIAL_CONFIG is missing. Ensure env-config.js is loaded before main.tsx.",
  );
}
for (const key of REQUIRED_CONFIG_KEYS) {
  const val = (config as unknown as Record<string, unknown>)[key];
  if (typeof val !== "string" || val.length === 0) {
    throw new Error(
      `AERODIAL_CONFIG.${key} is missing or empty. Check your .env values.`,
    );
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
