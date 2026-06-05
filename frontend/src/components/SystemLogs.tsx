import React, { useState, useRef, useEffect } from "react";

interface SystemLogsProps {
  logs: { time: string; message: string }[];
  isDarkMode: boolean;
  onClearLogs: () => void;
}

export const SystemLogs: React.FC<SystemLogsProps> = ({
  logs,
  isDarkMode,
  onClearLogs,
}) => {
  const [isCopied, setIsCopied] = useState(false);
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const formatLogsForExport = () => {
    return logs.map((log) => `[${log.time}] ${log.message}`).join("\n");
  };

  const handleCopyLogs = () => {
    if (logs.length === 0) return;
    navigator.clipboard.writeText(formatLogsForExport());
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 1000);
  };

  const handleDownloadLogs = () => {
    if (logs.length === 0) return;
    const blob = new Blob([formatLogsForExport()], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aerodial_system_logs_${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-slate-50 dark:bg-[#09090b] rounded-xl border border-slate-200 dark:border-[#3f3f46] shadow-sm dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col transition-colors duration-300">
      <div className="bg-white dark:bg-[#18181b] border-b border-slate-200 dark:border-[#3f3f46] px-4 py-2.5 flex justify-between items-center transition-colors duration-300">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-[#ef4444]/80 border border-[#ef4444]"></div>
            <div className="w-3 h-3 rounded-full bg-[#f59e0b]/80 border border-[#f59e0b]"></div>
            <div className="w-3 h-3 rounded-full bg-[#10b981]/80 border border-[#10b981]"></div>
          </div>
          <h3 className="m-0 text-[13px] font-semibold text-slate-500 dark:text-[#a1a1aa] tracking-widest uppercase font-['JetBrains_Mono']">
            System_Logs
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              const telemetryUrl =
                (window as any).AERODIAL_CONFIG?.TELEMETRY_URL ||
                "http://localhost:9080";
              window.open(`${telemetryUrl}/dashboard/home`, "_blank");
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-pink-50 dark:bg-[#ec4899]/10 text-[#ec4899] border border-pink-200 dark:border-[#ec4899]/20 hover:bg-[#ec4899] hover:text-white rounded transition-all ml-1"
            title="Open SIP Tracing Dashboard"
          >
            <svg
              className="w-3 h-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
              />
            </svg>
            Call Traces
          </button>
          <button
            onClick={handleCopyLogs}
            disabled={logs.length === 0}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-[#27272a] text-slate-600 dark:text-[#a1a1aa] hover:text-slate-900 dark:hover:text-[#f4f4f5] hover:bg-slate-200 dark:hover:bg-[#3f3f46] disabled:opacity-50 disabled:cursor-not-allowed rounded transition-all"
            title="Copy to Clipboard"
          >
            {isCopied ? (
              <span className="text-[#10b981]">Copied!</span>
            ) : (
              "Copy"
            )}
          </button>

          <button
            onClick={handleDownloadLogs}
            disabled={logs.length === 0}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-[#27272a] text-slate-600 dark:text-[#a1a1aa] hover:text-[#3b82f6] hover:bg-slate-200 dark:hover:bg-[#3f3f46] disabled:opacity-50 disabled:cursor-not-allowed rounded transition-all"
            title="Download as .txt"
          >
            Export
          </button>

          <div className="w-[1px] h-3 bg-slate-300 dark:bg-[#52525b] mx-1"></div>

          <button
            onClick={onClearLogs}
            disabled={logs.length === 0}
            className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#a1a1aa] hover:text-[#ef4444] hover:bg-red-50 dark:hover:bg-[#ef4444]/10 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-all"
          >
            Clear
          </button>
        </div>
      </div>

      <div
        ref={logContainerRef}
        className="relative p-4 h-[200px] overflow-y-auto custom-scrollbar font-['JetBrains_Mono'] text-[13px] leading-relaxed"
        style={{
          backgroundImage: isDarkMode
            ? "linear-gradient(rgba(16, 185, 129, 0.03) 1px, transparent 1px)"
            : "linear-gradient(rgba(0, 0, 0, 0.03) 1px, transparent 1px)",
          backgroundSize: "100% 4px",
        }}
      >
        <div className="absolute inset-0 shadow-[inset_0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-[inset_0_4px_20px_rgba(0,0,0,0.8)] pointer-events-none transition-shadow duration-300"></div>

        <div className="relative z-10">
          {logs.length === 0 ? (
            <div className="text-slate-400 dark:text-[#3f3f46] italic flex items-center gap-2">
              <span className="animate-pulse">Ready...</span>
            </div>
          ) : (
            logs.map((log, i) => (
              <div key={i} className="mb-1">
                <span className="text-slate-500 dark:text-[#52525b]">
                  [{log.time}]
                </span>{" "}
                <span
                  className={`${
                    log.message.toLowerCase().includes("failed") ||
                    log.message.toLowerCase().includes("error") ||
                    log.message.toLowerCase().includes("canceled")
                      ? "text-red-500 dark:text-[#ef4444]"
                      : log.message.toLowerCase().includes("answered") ||
                          log.message.toLowerCase().includes("live")
                        ? "text-emerald-600 dark:text-[#10b981] font-bold"
                        : "text-slate-700 dark:text-[#34d399]"
                  }`}
                >
                  {log.message}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
