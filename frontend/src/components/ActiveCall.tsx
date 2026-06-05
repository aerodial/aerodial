import React from "react";
import { NetworkIndicator } from "./NetworkIndicator";
import { formatTime } from "../utils/formatters";

interface ActiveCallProps {
  isMuted: boolean;
  isHeld: boolean;
  isRecording: boolean;
  networkQuality: string;
  duration: number;
  dialMode: "PSTN" | "SIP";
  legBCallId: string | null;
  localCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  remoteCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  sendDTMF: (tone: string) => void;
  toggleRecording: () => void;
  toggleMute: () => void;
  toggleHold: () => void;
  hangupCall: () => void;
  addLog: (message: string) => void;
}

export const ActiveCall: React.FC<ActiveCallProps> = ({
  isMuted,
  isHeld,
  isRecording,
  networkQuality,
  duration,
  dialMode,
  legBCallId,
  localCanvasRef,
  remoteCanvasRef,
  sendDTMF,
  toggleRecording,
  toggleMute,
  toggleHold,
  hangupCall,
  addLog,
}) => {
  const dtmfTones = [
    "1", "2", "3",
    "4", "5", "6",
    "7", "8", "9",
    "*", "0", "#",
  ];

  return (
    <div className="flex flex-col sm:flex-row gap-5 mb-5">
      <div className="flex flex-row sm:flex-col gap-4 min-w-[160px]">
        <div className="relative bg-slate-50 dark:bg-[#09090b] p-3.5 rounded-xl border border-slate-200 dark:border-[#27272a] shadow-inner dark:shadow-[inset_0_2px_15px_rgba(0,0,0,0.6)] w-full h-fit overflow-hidden group transition-colors">
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#3b82f6]/10 to-transparent pointer-events-none"></div>

          <div className="flex justify-between items-center mb-2.5 relative z-10">
            <div className="flex items-center gap-1.5">
              <svg
                className="w-3.5 h-3.5 text-[#3b82f6]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                />
              </svg>
              <span className="text-[11px] text-slate-600 dark:text-[#e4e4e7] font-bold uppercase tracking-widest">
                You
              </span>
            </div>

            {!isMuted && (
              <span
                className="flex h-1.5 w-1.5 relative"
                title="Microphone Active"
              >
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#3b82f6] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#3b82f6]"></span>
              </span>
            )}
          </div>

          <div className="relative z-10 bg-white dark:bg-black/60 rounded-lg border border-slate-200 dark:border-[#3f3f46]/40 p-1 flex justify-center">
            <canvas
              ref={localCanvasRef}
              width="140"
              height="55"
              className={`bg-transparent transition-opacity duration-300 ${isMuted ? "opacity-30 grayscale" : "opacity-90 drop-shadow-[0_0_6px_rgba(59,130,246,0.6)] group-hover:opacity-100"}`}
            />
          </div>
        </div>

        <div className="relative bg-slate-50 dark:bg-[#09090b] p-3.5 rounded-xl border border-slate-200 dark:border-[#27272a] shadow-inner dark:shadow-[inset_0_2px_15px_rgba(0,0,0,0.6)] w-full h-fit overflow-hidden group transition-colors">
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#a855f7]/10 to-transparent pointer-events-none"></div>

          <div className="flex justify-between items-center mb-2.5 relative z-10">
            <div className="flex items-center gap-1.5">
              <svg
                className="w-3.5 h-3.5 text-[#a855f7]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              <span className="text-[11px] text-slate-600 dark:text-[#e4e4e7] font-bold uppercase tracking-widest">
                VoiceAI Agent
              </span>
            </div>

            <span
              className="flex h-1.5 w-1.5 relative"
              title="Remote Audio Active"
            >
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#a855f7] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#a855f7]"></span>
            </span>
          </div>

          <div className="relative z-10 bg-white dark:bg-black/60 rounded-lg border border-slate-200 dark:border-[#3f3f46]/40 p-1 flex justify-center">
            <canvas
              ref={remoteCanvasRef}
              width="140"
              height="55"
              className={`bg-transparent opacity-90 transition-opacity duration-300 drop-shadow-[0_0_6px_rgba(168,85,247,0.6)] group-hover:opacity-100 ${isHeld ? "opacity-30 grayscale" : ""}`}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 bg-white dark:bg-gradient-to-br dark:from-[#18181b]/90 dark:to-[#09090b] border border-slate-200 dark:border-[rgba(236,72,153,0.25)] rounded-xl p-6 shadow-sm dark:shadow-[0_10px_30px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.05)] relative flex flex-col justify-center transition-colors">
        <div className="absolute top-5 right-6">
          <NetworkIndicator quality={networkQuality} />
        </div>

        <div className="text-center mb-8 mt-2 flex flex-col items-center">
          <div
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-md mb-4 shadow-sm transition-colors duration-300 ${
              isHeld
                ? "bg-[#f59e0b]/10 border-[#f59e0b]/30 text-[#f59e0b]"
                : "bg-[#10b981]/10 border-[#10b981]/30 text-[#10b981]"
            }`}
          >
            <span className="relative flex h-2 w-2">
              {!isHeld && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10b981] opacity-75"></span>
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${isHeld ? "bg-[#f59e0b]" : "bg-[#10b981]"}`}
              ></span>
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest mt-[1px]">
              {isHeld ? "Call on Hold" : "Active Call"}
            </span>
          </div>

          <div className="relative flex justify-center items-center mb-4">
            <div
              className={`absolute w-[120%] h-[120%] blur-3xl rounded-full opacity-20 transition-all duration-500 ${isHeld ? "bg-[#f59e0b]" : "bg-[#10b981]"}`}
            ></div>
            <span
              className={`relative font-['JetBrains_Mono'] text-[56px] font-semibold tracking-wider leading-none transition-colors duration-300 ${
                isHeld
                  ? "text-[#f59e0b] dark:text-[#fde68a] drop-shadow-none dark:drop-shadow-[0_0_20px_rgba(245,158,11,0.5)]"
                  : "text-slate-800 dark:text-white drop-shadow-none dark:drop-shadow-[0_0_30px_rgba(16,185,129,0.5)]"
              }`}
            >
              {formatTime(duration)}
            </span>
          </div>
          {dialMode === "PSTN" && (
            <div className="flex flex-col items-center w-full max-w-[220px] mb-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center justify-center gap-3 w-full mb-3 opacity-60">
                <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-slate-300 dark:to-[#52525b]"></div>
                <div className="flex items-center gap-1.5 text-slate-400 dark:text-[#a1a1aa]">
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <rect x="3" y="3" width="6" height="6" rx="1" strokeWidth="2" />
                    <rect x="15" y="3" width="6" height="6" rx="1" strokeWidth="2" />
                    <rect x="3" y="15" width="6" height="6" rx="1" strokeWidth="2" />
                    <rect x="15" y="15" width="6" height="6" rx="1" strokeWidth="2" />
                  </svg>
                  <span className="text-[9px] font-bold uppercase tracking-[0.25em] mt-[1px]">
                    DTMF Tones
                  </span>
                </div>
                <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-slate-300 dark:to-[#52525b]"></div>
              </div>

              <div className="grid grid-cols-3 gap-2 w-full">
                {dtmfTones.map((tone) => (
                  <button
                    key={tone}
                    onClick={() => sendDTMF(tone)}
                    className="bg-slate-50 dark:bg-[#18181b]/80 backdrop-blur-sm border border-slate-200 dark:border-[#3f3f46] hover:border-[#ec4899] dark:hover:border-[#ec4899] text-slate-600 dark:text-[#a1a1aa] hover:text-[#ec4899] dark:hover:text-white hover:bg-pink-50 dark:hover:bg-[rgba(236,72,153,0.15)] hover:shadow-sm dark:hover:shadow-[0_0_15px_rgba(236,72,153,0.2)] rounded-xl py-3 text-[20px] font-['JetBrains_Mono'] font-medium transition-all duration-200 active:scale-90 active:bg-[#ec4899] active:text-white group"
                  >
                    {tone}
                  </button>
                ))}
              </div>
            </div>
          )}
          {legBCallId && (
            <div className="mt-4 flex items-center justify-center gap-2 bg-slate-100 dark:bg-[#09090b]/80 border border-slate-200 dark:border-[#3f3f46] rounded-md px-3 py-1.5 w-max mx-auto shadow-inner group transition-colors">
              <span className="text-[10px] text-slate-500 dark:text-[#a1a1aa] uppercase tracking-wider font-bold">
                Trace ID:
              </span>
              <span
                className="text-[11px] font-['JetBrains_Mono'] text-[#ec4899] max-w-[150px] truncate"
                title={legBCallId}
              >
                {legBCallId}
              </span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(legBCallId);
                  addLog("Trace ID copied to clipboard");
                }}
                className="ml-1 text-slate-400 hover:text-slate-600 dark:text-[#71717a] dark:group-hover:text-[#f4f4f5] transition-colors"
                title="Copy ID"
              >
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
                    d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                  ></path>
                </svg>
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-center gap-3 sm:gap-4 flex-wrap">
          <button
            onClick={toggleRecording}
            className={`min-w-[110px] px-4 py-3 text-[14px] font-semibold border rounded-lg transition-all flex items-center justify-center gap-2 ${
              isRecording
                ? "bg-[#ef4444]/10 text-[#ef4444] border-[#ef4444]/50 shadow-[0_0_15px_rgba(239,68,68,0.2)] animate-pulse"
                : "bg-slate-100 dark:bg-[#27272a]/50 text-slate-700 dark:text-[#f4f4f5] border border-slate-200 dark:border-[#3f3f46] hover:bg-slate-200 dark:hover:bg-[#3f3f46]"
            }`}
          >
            {isRecording ? (
              <>
                <span className="w-2 h-2 rounded-full bg-[#ef4444]"></span>
                Recording
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-[#a1a1aa]"></span>
                Record
              </>
            )}
          </button>

          <button
            onClick={toggleMute}
            className={`min-w-[110px] px-4 py-3 text-[14px] font-semibold border rounded-lg transition-all ${
              isMuted
                ? "bg-[#ff4444]/10 text-[#ff4444] border-[#cc0000] shadow-[0_0_10px_rgba(204,0,0,0.2)]"
                : "bg-slate-100 dark:bg-[#27272a]/50 text-slate-700 dark:text-[#f4f4f5] border border-slate-200 dark:border-[#3f3f46] hover:bg-slate-200 dark:hover:bg-[#3f3f46]"
            }`}
          >
            {isMuted ? "Unmute" : "Mute"}
          </button>

          <button
            onClick={toggleHold}
            className={`min-w-[110px] px-4 py-3 text-[14px] font-semibold border rounded-lg transition-all ${
              isHeld
                ? "bg-[#f59e0b]/10 text-[#f59e0b] border-[#d97706] shadow-[0_0_10px_rgba(245,158,11,0.2)]"
                : "bg-slate-100 dark:bg-[#27272a]/50 text-slate-700 dark:text-[#f4f4f5] border border-slate-200 dark:border-[#3f3f46] hover:bg-slate-200 dark:hover:bg-[#3f3f46]"
            }`}
          >
            {isHeld ? "Resume" : "Hold"}
          </button>

          <button
            onClick={hangupCall}
            className="group relative min-w-[200px] flex items-center justify-center gap-2 px-5 py-3 text-[14px] font-bold text-white bg-[#ef4444] hover:bg-[#dc2626] rounded-xl transition-all duration-300 shadow-sm hover:shadow-[0_4px_12px_rgba(239,68,68,0.25)] hover:-translate-y-[1px] active:scale-[0.98] overflow-hidden"
          >
            <div className="absolute inset-0 border-t border-white/20 rounded-lg pointer-events-none"></div>
            <svg
              className="w-4 h-4 transition-transform duration-300 group-hover:rotate-[135deg]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M16 8l2.586-2.586a2 2 0 00-2.828-2.828l-2.586 2.586m-4.242 4.242L6.343 6.828a2 2 0 00-2.828 2.828l2.586 2.586m5.657 5.657l-2.586 2.586a2 2 0 01-2.828-2.828l2.586-2.586m4.242-4.242l2.586-2.586a2 2 0 012.828 2.828l-2.586 2.586"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M3 10a15.442 15.442 0 0018 0"
              />
            </svg>
            <span className="tracking-wide relative z-10">Hang Up</span>
          </button>
        </div>
      </div>
    </div>
  );
};
