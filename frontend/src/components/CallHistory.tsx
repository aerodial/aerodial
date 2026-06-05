import React, { useState } from "react";
import { getLocalFormattedDate } from "../utils/formatters";
import type { CallRecord } from "../types";

interface CallHistoryProps {
  callHistory: CallRecord[];
  clearHistory: () => void;
  deleteHistoryRecord: (id: string) => void;
  onLoadCall: (call: CallRecord) => void;
  onCopyTrace: (traceId: string) => void;
  onLaunchHomer: (traceId: string) => void;
}

export const CallHistory: React.FC<CallHistoryProps> = ({
  callHistory,
  clearHistory,
  deleteHistoryRecord,
  onLoadCall,
  onCopyTrace,
  onLaunchHomer,
}) => {
  const [historySearch, setHistorySearch] = useState("");
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null);

  const pstnDomain = (
    (window as any).AERODIAL_CONFIG?.PSTN_GATEWAY_DOMAIN || ""
  ).trim();
  const isPstn = (target: string) =>
    !!pstnDomain && target.includes(pstnDomain);

  const filteredHistory = callHistory.filter((call) => {
    if (!historySearch.trim()) return true;

    const searchTokens =
      historySearch
        .toLowerCase()
        .trim()
        .match(/(\d{1,2}\s+[a-z]{3,}|[^\s]+)/g) || [];

    let searchableData = `
      ${call.target} 
      ${call.status} 
      ${getLocalFormattedDate(call.timestamp || call.date)}
      ${call.traceId || ""} 
      ${call.transport || ""}
    `.toLowerCase();

    if (call.headers) {
      Object.entries(call.headers).forEach(([key, value]) => {
        searchableData += ` ${key.toLowerCase()} ${String(value).toLowerCase()}`;
      });
    }

    return searchTokens.every((token) => searchableData.includes(token));
  });

  return (
    <div className="bg-slate-50 dark:bg-[#09090b]/50 p-5 rounded-xl border border-slate-200 dark:border-[#3f3f46] transition-colors">
      <div className="flex justify-between items-center mb-3">
        <h3 className="m-0 text-base font-medium flex items-center">
          <span className="inline-block w-1 h-4 bg-[#10b981] mr-2.5 rounded-sm"></span>
          Call History
        </h3>
        {callHistory && callHistory.length > 0 && (
          <button
            onClick={clearHistory}
            className="px-3 py-1 text-[12px] bg-transparent text-slate-400 dark:text-[#a1a1aa] hover:text-[#ef4444] border border-transparent hover:border-[rgba(239,68,68,0.3)] rounded transition-all"
          >
            Clear History
          </button>
        )}
      </div>

      {callHistory && callHistory.length > 0 && (
        <div className="relative mb-3 group">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#52525b] group-focus-within:text-[#ec4899] transition-colors">
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Search by number, domain, date, trace or headers..."
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-[12px] bg-white dark:bg-[#18181b] border border-slate-300 dark:border-[#27272a] text-slate-900 dark:text-[#f4f4f5] rounded-lg outline-none transition-all focus:border-[#ec4899] focus:ring-1 focus:ring-[#ec4899]/30 placeholder-slate-400 dark:placeholder-[#52525b] shadow-sm dark:shadow-none"
          />
        </div>
      )}

      <div className="max-h-[600px] overflow-y-auto custom-scrollbar pr-2">
        {!filteredHistory || filteredHistory.length === 0 ? (
          <div className="text-slate-500 dark:text-[#a1a1aa] text-sm italic py-4 text-center border border-dashed border-slate-300 dark:border-[#3f3f46] rounded-lg">
            {callHistory.length === 0
              ? "No previous calls found."
              : "No matches found."}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredHistory.map((call) => {
              const searchTokens =
                historySearch
                  .toLowerCase()
                  .trim()
                  .match(/(\d{1,2}\s+[a-z]{3,}|[^\s]+)/g) || [];
              const isHeaderMatch =
                searchTokens.length > 0 &&
                call.headers &&
                searchTokens.some((token) =>
                  Object.entries(call.headers!).some(
                    ([k, v]) =>
                      k.toLowerCase().includes(token) ||
                      String(v).toLowerCase().includes(token),
                  ),
                );

              const isAccordionOpen =
                expandedCallId === call.id || isHeaderMatch;

              return (
                <div
                  key={call.id}
                  onClick={() => onLoadCall(call)}
                  className="relative flex flex-col p-3 bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] rounded-lg hover:border-[#ec4899] dark:hover:border-[#ec4899] shadow-sm dark:shadow-none cursor-pointer transition-all duration-300 overflow-hidden group"
                  title="Click to load into dialer"
                >
                  <div className="flex justify-between items-start w-full">
                    <div className="flex-1 min-w-0 mr-3">
                      <div className="font-medium text-[14px] flex items-center gap-2 text-slate-900 dark:text-[#f4f4f5] group-hover:text-[#ec4899] transition-colors overflow-hidden">
                        <span className="flex-shrink-0">
                          {call.direction === "Outbound" ? "↗" : "↙"}
                        </span>
                        <span className="truncate min-w-0 w-full">
                          {call.target.includes(pstnDomain)
                            ? call.target.split("@")[0]
                            : call.target || "Unknown"}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-col gap-2">
                        <div className="flex items-center text-[10px] font-['JetBrains_Mono'] font-medium tracking-wide">
                          <span className="text-slate-500 dark:text-[#a1a1aa] font-semibold">
                            {getLocalFormattedDate(call.timestamp || call.date)}
                          </span>

                          <span className="text-slate-300 dark:text-[#3f3f46] mx-2.5">
                            •
                          </span>

                          <span className="text-[#ec4899] font-semibold">
                            {call.target.includes(pstnDomain) ? "PSTN" : "SIP"}
                          </span>

                          {call.transport &&
                            !call.target.includes(pstnDomain) && (
                              <>
                                <span className="text-slate-300 dark:text-[#3f3f46] mx-2.5">
                                  •
                                </span>
                                <span className="text-slate-500 dark:text-[#a1a1aa] font-bold tracking-wide">
                                  {call.transport}
                                </span>
                              </>
                            )}
                        </div>

                        {call.traceId && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                onCopyTrace(call.traceId!);
                              }}
                              className="flex items-center gap-1.5 hover:opacity-75 transition-opacity cursor-pointer"
                              title="Click to copy Call-ID"
                            >
                              <span className="text-[9px] text-slate-400 dark:text-[#71717a] font-bold uppercase tracking-wider">
                                Trace:
                              </span>
                              <span className="text-[10px] font-['JetBrains_Mono'] text-[#ec4899] truncate max-w-[140px]">
                                {call.traceId}
                              </span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onLaunchHomer(call.traceId!);
                              }}
                              className="text-slate-400 dark:text-[#52525b] hover:text-[#ec4899] transition-colors"
                              title="Open HOMER"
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
                            </button>
                          </div>
                        )}

                        {call.headers &&
                          Object.keys(call.headers).length > 0 && (
                            <div className="mt-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedCallId(
                                    isAccordionOpen && !isHeaderMatch
                                      ? null
                                      : call.id,
                                  );
                                }}
                                className={`flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded transition-all duration-200 border w-max ${
                                  isAccordionOpen
                                    ? "bg-[#ec4899]/10 text-[#ec4899] border-[#ec4899]/20"
                                    : "bg-transparent border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-[#71717a] dark:hover:bg-[#27272a] dark:hover:text-[#a1a1aa]"
                                }`}
                                title="View JSON Headers"
                              >
                                <span className="font-['JetBrains_Mono'] text-[11px] font-black -mt-[1px]">{`{ }`}</span>
                                {isAccordionOpen
                                  ? "Hide Headers"
                                  : "View Headers"}
                              </button>
                            </div>
                          )}
                      </div>
                    </div>

                    <div className="flex items-start gap-3 pl-3 flex-shrink-0">
                      <div className="flex flex-col items-end">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded flex items-center ${
                            call.status === "Completed"
                              ? "bg-[rgba(16,185,129,0.15)] text-[#10b981]"
                              : call.status === "Missed"
                                ? "bg-[rgba(245,158,11,0.15)] text-[#f59e0b]"
                                : "bg-[rgba(239,68,68,0.15)] text-[#ef4444]"
                          }`}
                        >
                          {call.status}
                        </span>
                        {call.status === "Completed" && (
                          <span className="text-[12px] font-['JetBrains_Mono'] text-slate-500 dark:text-[#a1a1aa] mt-1">
                            {call.duration}
                          </span>
                        )}
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteHistoryRecord(call.id);
                        }}
                        className="flex items-center justify-center w-6 h-6 rounded-md bg-transparent text-slate-400 dark:text-[#71717a] hover:bg-red-50 hover:text-red-500 dark:hover:bg-[rgba(239,68,68,0.15)] dark:hover:text-[#ef4444] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                        title="Delete call"
                      >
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
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {isAccordionOpen && call.headers && (
                    <div
                      className="mt-3 bg-slate-50 dark:bg-[#09090b] rounded-md border border-slate-200 dark:border-[#3f3f46] p-2.5 max-h-[150px] overflow-y-auto custom-scrollbar animate-in slide-in-from-top-2 duration-200"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="text-[10px] font-bold text-[#ec4899] uppercase tracking-widest mb-2 border-b border-slate-200 dark:border-[#27272a] pb-1 flex justify-between">
                        <span>Custom SIP Headers</span>
                        {isHeaderMatch && (
                          <span className="text-[#10b981]">Match Found</span>
                        )}
                      </div>
                      <div className="font-['JetBrains_Mono'] text-[11px] leading-relaxed">
                        {Object.entries(call.headers).map(([key, val]) => {
                          const rowString = `${key} ${val}`.toLowerCase();
                          const isRowMatch =
                            searchTokens.length > 0 &&
                            searchTokens.some((t) => rowString.includes(t));

                          return (
                            <div
                              key={key}
                              className={`flex flex-col sm:flex-row sm:gap-2 mb-1.5 last:mb-0 transition-colors ${
                                isRowMatch
                                  ? "bg-[#ec4899]/20 -mx-1.5 px-1.5 py-0.5 rounded border border-[#ec4899]/30"
                                  : ""
                              }`}
                            >
                              <span className="text-[#3b82f6] font-semibold shrink-0">
                                {key}:
                              </span>
                              <span
                                className={`break-all ${
                                  isRowMatch
                                    ? "text-slate-900 dark:text-white"
                                    : "text-slate-600 dark:text-[#d4d4d8]"
                                }`}
                              >
                                {val as string}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
