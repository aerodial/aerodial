import React from "react";

interface HeaderProps {
  isDarkMode: boolean;
  setIsDarkMode: (value: boolean) => void;
  isTelemetryConnected: boolean;
  isConnected: boolean;
  status: string;
  onCheckTelemetryStatus: () => void | Promise<void>;
  onReconnectSIP: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isDarkMode,
  setIsDarkMode,
  isTelemetryConnected,
  isConnected,
  status,
  onCheckTelemetryStatus,
  onReconnectSIP,
}) => {
  // Check if telemetry is configured
  const telemetryUrl = (window as any).AERODIAL_CONFIG?.TELEMETRY_URL;
  const showTelemetryPill = !!telemetryUrl;

  return (
    <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
      <h1 className="font-semibold text-3xl m-0 tracking-tight flex items-center gap-3">
        AeroDial
      </h1>
      <div className="flex items-center gap-3">
        <button
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="flex items-center justify-center w-[34px] h-[34px] rounded-full border transition-all duration-300 bg-white border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 hover:scale-105 active:scale-95 shadow-sm dark:bg-[#27272a]/50 dark:border-[#3f3f46] dark:text-[#a1a1aa] dark:hover:text-white"
          title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDarkMode ? (
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
          ) : (
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
              />
            </svg>
          )}
        </button>
        
        {/* Telemetry Status Pill - Only show if TELEMETRY_URL is configured */}
        {showTelemetryPill && (
          <div
            onClick={() => {
              if (!isTelemetryConnected) {
                onCheckTelemetryStatus();
                if (!isConnected) onReconnectSIP();
              }
            }}
            className={`flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border backdrop-blur-sm transition-all duration-500 shadow-sm ${
              isTelemetryConnected
                ? "bg-[rgba(16,185,129,0.1)] text-[#10b981] border-[rgba(16,185,129,0.25)]"
                : "bg-[rgba(239,68,68,0.1)] text-[#ef4444] border-[rgba(239,68,68,0.25)] cursor-pointer hover:bg-[rgba(239,68,68,0.2)] hover:scale-105 active:scale-95"
            }`}
            title={
              isTelemetryConnected
                ? "Homer telemetry reachable"
                : "Homer telemetry unreachable - click to retry"
            }
          >
            <span className="relative flex h-2 w-2">
              {!isTelemetryConnected && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ef4444] opacity-75"></span>
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isTelemetryConnected ? "bg-[#10b981]" : "bg-[#ef4444]"
                }`}
              ></span>
            </span>

            <span className="text-[12px] font-bold tracking-wider uppercase flex items-center gap-1.5">
              {isTelemetryConnected ? "TELEMETRY" : "TELEMETRY OFF"}

              {!isTelemetryConnected && (
                <svg
                  className="w-3.5 h-3.5 ml-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.5"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              )}
            </span>
          </div>
        )}
        
        <div
          onClick={() => {
            if (!isConnected) onReconnectSIP();
          }}
          className={`flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border backdrop-blur-sm transition-all duration-500 shadow-sm ${
            isConnected
              ? "bg-[rgba(16,185,129,0.1)] text-[#10b981] border-[rgba(16,185,129,0.25)]"
              : "bg-[rgba(236,72,153,0.1)] text-[#ec4899] border-[rgba(236,72,153,0.25)] cursor-pointer hover:bg-[rgba(236,72,153,0.2)] hover:scale-105 active:scale-95"
          }`}
          title={
            isConnected
              ? "SIP Server Connected"
              : "Connection lost. Click to reconnect."
          }
        >
          <span className="relative flex h-2 w-2">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                isConnected ? "bg-[#10b981]" : "bg-[#ec4899]"
              }`}
            ></span>
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isConnected ? "bg-[#10b981]" : "bg-[#ec4899]"
              }`}
            ></span>
          </span>

          <span className="text-[12px] font-bold tracking-wider uppercase flex items-center gap-1.5">
            {isConnected ? status : "OFFLINE • CLICK TO RECONNECT"}

            {!isConnected && (
              <svg
                className="w-3.5 h-3.5 ml-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            )}
          </span>
        </div>
      </div>
    </div>
  );
};