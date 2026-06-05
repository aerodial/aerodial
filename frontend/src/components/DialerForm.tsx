import React, { useState } from "react";
import { CustomDeviceSelect } from "./CustomDeviceSelect";
import type { HeaderField } from "../types";

interface DialerFormProps {
  dialMode: "PSTN" | "SIP";
  setDialMode: (mode: "PSTN" | "SIP") => void;
  pstnNumber: string;
  setPstnNumber: (num: string) => void;
  domain: string;
  setDomain: (domain: string) => void;
  extension: string;
  setExtension: (ext: string) => void;
  port: string;
  setPort: (port: string) => void;
  useTls: boolean;
  setUseTls: (useTls: boolean) => void;
  customHeaders: HeaderField[];
  setCustomHeaders: React.Dispatch<React.SetStateAction<HeaderField[]>>;
  selectedInput: string;
  setSelectedInput: (val: string) => void;
  selectedOutput: string;
  setSelectedOutput: (val: string) => void;
  micOptions: any[];
  speakerOptions: any[];
  isCallActive: boolean;
  isDialing: boolean;
  isDialDisabled: boolean;
  handleCall: () => void;
  addLog: (msg: string) => void;
}

export const DialerForm: React.FC<DialerFormProps> = ({
  dialMode,
  setDialMode,
  pstnNumber,
  setPstnNumber,
  domain,
  setDomain,
  extension,
  setExtension,
  port,
  setPort,
  useTls,
  setUseTls,
  customHeaders,
  setCustomHeaders,
  selectedInput,
  setSelectedInput,
  selectedOutput,
  setSelectedOutput,
  micOptions,
  speakerOptions,
  isCallActive,
  isDialing,
  isDialDisabled,
  handleCall,
  addLog,
}) => {
  const KNOWN_SBCS = (window as any).AERODIAL_CONFIG?.KNOWN_SBCS || [];
  const CCAAS_PRESETS = (window as any).AERODIAL_CONFIG?.CCAAS_PRESETS || [];

  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isPresetOpen, setIsPresetOpen] = useState(false);
  const [showInvitePaste, setShowInvitePaste] = useState(false);
  const [inviteText, setInviteText] = useState("");
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const domainQuery = domain.toLowerCase();
  const filteredSBCs = KNOWN_SBCS.filter(
    (sbc: any) =>
      sbc.domain.toLowerCase().includes(domainQuery) ||
      sbc.label.toLowerCase().includes(domainQuery)
  );

  const handleExtractHeaders = () => {
    if (!inviteText.trim()) return;

    const extracted: HeaderField[] = [];
    const ignoreList = [
      "x-transport-preference",
      "x-target-uri",
      "x-pass-headers",
    ];

    try {
      const parsedJson = JSON.parse(inviteText.trim());

      if (
        parsedJson &&
        typeof parsedJson === "object" &&
        !Array.isArray(parsedJson)
      ) {
        Object.entries(parsedJson).forEach(([key, value]) => {
          const lowerKey = key.toLowerCase();

          if (
            (lowerKey.startsWith("x-") ||
              lowerKey.startsWith("p-") ||
              lowerKey === "user-to-user") &&
            !ignoreList.includes(lowerKey)
          ) {
            extracted.push({
              id: Date.now() + Math.random(),
              key: key.trim(),
              value:
                typeof value === "string"
                  ? value.trim()
                  : JSON.stringify(value),
            });
          }
        });
      }
    } catch (e) {
      const lines = inviteText.split("\n");
      lines.forEach((line) => {
        const match = line.match(
          /^([XP]-[a-zA-Z0-9-]+|User-to-User):\s*(.*)$/i
        );

        if (match) {
          const key = match[1].trim();
          const value = match[2].trim();

          if (!ignoreList.includes(key.toLowerCase())) {
            extracted.push({
              id: Date.now() + Math.random(),
              key: key,
              value: value,
            });
          }
        }
      });
    }

    if (extracted.length > 0) {
      setCustomHeaders((prev) => [...prev, ...extracted]);
      addLog(
        `Extracted ${extracted.length} valid X/P- or UUI Header(s) from pasted payload.`
      );
      setInviteText("");
      setShowInvitePaste(false);
    } else {
      addLog("No valid X-, P-, UUI headers found in the pasted text.");
    }
  };

  const handleLoadPreset = (
    presetHeaders: { key: string; value: string }[]
  ) => {
    const formattedHeaders = presetHeaders.map((h, i) => ({
      id: Date.now() + i,
      key: h.key,
      value: h.value,
    }));
    setCustomHeaders(formattedHeaders);
    addLog("Loaded CCaaS simulation headers.");
  };

  return (
    <div className="bg-slate-50 dark:bg-[#09090b]/50 p-6 rounded-xl mb-5 border border-slate-200 dark:border-[#3f3f46] transition-colors">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
        <h3 className="font-medium text-[1.1rem] flex items-center m-0">
          <span className="inline-block w-1 h-4 bg-[#ec4899] mr-2.5 rounded-sm"></span>
          Destination
        </h3>

        <div className="flex bg-slate-100 dark:bg-[#18181b] p-1 rounded-xl border border-slate-200 dark:border-[#27272a] shadow-inner dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] w-full sm:w-[240px]">
          <button
            onClick={() => setDialMode("PSTN")}
            className={`flex-1 py-2 text-[12px] font-bold tracking-widest uppercase rounded-lg transition-all duration-300 flex items-center justify-center gap-2 ${
              dialMode === "PSTN"
                ? "bg-white dark:bg-[#27272a] text-slate-900 dark:text-white shadow border border-slate-200/50 dark:border-[#3f3f46]"
                : "text-slate-500 hover:text-slate-700 dark:text-[#71717a] dark:hover:text-[#a1a1aa] border border-transparent shadow-none"
            }`}
          >
            <svg
              className={`w-3.5 h-3.5 transition-colors ${dialMode === "PSTN" ? "text-[#ec4899]" : "currentColor"}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
            PSTN
          </button>
          <button
            onClick={() => setDialMode("SIP")}
            className={`flex-1 py-2 text-[12px] font-bold tracking-widest uppercase rounded-lg transition-all duration-300 flex items-center justify-center gap-2 ${
              dialMode === "SIP"
                ? "bg-white dark:bg-[#27272a] text-slate-900 dark:text-white shadow border border-slate-200/50 dark:border-[#3f3f46]"
                : "text-slate-500 hover:text-slate-700 dark:text-[#71717a] dark:hover:text-[#a1a1aa] border border-transparent shadow-none"
            }`}
          >
            <svg
              className={`w-3.5 h-3.5 transition-colors ${dialMode === "SIP" ? "text-[#ec4899]" : "currentColor"}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
            </svg>
            SIP
          </button>
        </div>
      </div>

      {dialMode === "PSTN" ? (
        <div className="relative mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <label className="block text-[12px] text-slate-500 dark:text-[#a1a1aa] mb-2 font-medium ml-1">
            Phone Number <span className="text-[#ef4444]">*</span>
          </label>
          <div className="relative group">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#71717a] group-focus-within:text-[#ec4899] transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </span>
            <input
              type="tel"
              placeholder="+1 (555) 000-0000"
              value={pstnNumber}
              onChange={(e) => setPstnNumber(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 text-[18px] font-['JetBrains_Mono'] tracking-wider bg-white dark:bg-[#18181b] border border-slate-300 dark:border-[#3f3f46] text-slate-900 dark:text-[#f4f4f5] rounded-xl outline-none transition-all focus:border-[#ec4899] focus:shadow-[0_0_0_3px_rgba(236,72,153,0.15)] shadow-sm dark:shadow-inner placeholder-slate-400 dark:placeholder-[#52525b]"
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-[#71717a] mt-2 ml-1">
            Include country code (e.g., +1 for US, +91 for India)
          </p>
          {(() => {
            const t = (window as any).AERODIAL_CONFIG?.PSTN_TRANSPORT;
            const norm = typeof t === "string" ? t.trim().toLowerCase() : "";
            const isTls = norm === "tls";
            const label = isTls ? "PSTN: TLS" : "PSTN: UDP";
            const cls = isTls
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
              : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
            return (
              <span className={`inline-block mt-2 ml-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${cls}`}>
                {label}
              </span>
            );
          })()}
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="relative mb-4">
            <label className="block text-[12px] text-slate-500 dark:text-[#a1a1aa] mb-1.5 font-medium ml-1">
              SIP Domain <span className="text-[#ef4444]">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="e.g., sip.twilio.com"
                value={domain}
                onChange={(e) => {
                  setDomain(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="w-full px-4 py-3 pr-10 text-[15px] bg-white dark:bg-[#09090b] border border-slate-300 dark:border-[#3f3f46] text-slate-900 dark:text-[#f4f4f5] placeholder-slate-400 dark:placeholder-[#52525b] rounded-lg outline-none transition-all focus:border-[#ec4899] focus:ring-1 focus:ring-[#ec4899]/30 shadow-sm dark:shadow-none relative z-20"
              />
              {domain && (
                <button
                  onClick={() => {
                    setDomain("");
                    setShowSuggestions(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#a1a1aa] hover:text-[#ef4444] transition-colors p-1 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-[#27272a] z-30"
                  title="Clear"
                >
                  ✕
                </button>
              )}
            </div>

            {showSuggestions && domain && filteredSBCs.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#3f3f46] rounded-lg shadow-xl dark:shadow-[0_10px_40px_rgba(0,0,0,0.8)] overflow-hidden z-50">
                <div className="px-3 py-2 text-[11px] font-semibold text-slate-500 dark:text-[#a1a1aa] uppercase tracking-widest bg-slate-100 dark:bg-[#27272a]/50 border-b border-slate-200 dark:border-[#3f3f46]">
                  {domainQuery ? "Matching Domains" : "Select Known Domain"}
                </div>
                {filteredSBCs.map((sbc: any) => (
                  <div
                    key={sbc.domain}
                    onMouseDown={() => {
                      setDomain(sbc.domain);
                      setShowSuggestions(false);
                    }}
                    className="px-4 py-3 cursor-pointer hover:bg-pink-50 dark:hover:bg-[rgba(236,72,153,0.15)] transition-colors border-b last:border-0 border-slate-100 dark:border-[#3f3f46]/50 group flex justify-between items-center"
                  >
                    <span className="font-semibold text-slate-700 dark:text-[#f4f4f5] group-hover:text-[#ec4899] transition-colors">
                      {sbc.domain}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-[#71717a] bg-slate-100 dark:bg-[#27272a] px-2 py-1 rounded group-hover:bg-[#ec4899]/10 dark:group-hover:bg-[#ec4899]/20 group-hover:text-[#ec4899] transition-colors">
                      {sbc.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-4 mb-6">
            <div className="flex-1">
              <label className="block text-[12px] text-slate-500 dark:text-[#a1a1aa] mb-1.5 font-medium ml-1">
                Extension <span className="text-[#52525b] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="default"
                value={extension}
                onChange={(e) => setExtension(e.target.value)}
                className="w-full px-4 py-2.5 text-[14px] bg-white dark:bg-[#09090b] border border-slate-300 dark:border-[#3f3f46] text-slate-900 dark:text-[#f4f4f5] placeholder-slate-400 dark:placeholder-[#52525b] rounded-lg outline-none transition-all focus:border-[#ec4899] focus:ring-1 focus:ring-[#ec4899]/30 shadow-sm dark:shadow-none"
              />
            </div>
            <div className="w-[120px]">
              <label className="block text-[12px] text-slate-500 dark:text-[#a1a1aa] mb-1.5 font-medium ml-1">
                Port <span className="text-[#52525b] font-normal">(Auto)</span>
              </label>
              <input
                type="text"
                placeholder={useTls ? "5061" : "5060"}
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="w-full px-4 py-2.5 text-[14px] bg-white dark:bg-[#09090b] border border-slate-300 dark:border-[#3f3f46] text-slate-900 dark:text-[#f4f4f5] placeholder-slate-400 dark:placeholder-[#52525b] rounded-lg outline-none transition-all focus:border-[#ec4899] focus:ring-1 focus:ring-[#ec4899]/30 shadow-sm dark:shadow-none"
              />
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-5 mt-2">
        <CustomDeviceSelect
          label="Microphone"
          value={selectedInput}
          options={micOptions}
          onChange={setSelectedInput}
          disabled={isCallActive}
          icon={
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          }
        />
        <CustomDeviceSelect
          label="Speaker"
          value={selectedOutput}
          options={speakerOptions}
          onChange={setSelectedOutput}
          icon={
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          }
        />
      </div>

      {dialMode === "SIP" && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4 ml-1 relative">
              <label className="text-[12px] text-slate-500 dark:text-[#a1a1aa] font-medium uppercase tracking-widest">
                Custom SIP Headers
              </label>

              <div className="flex items-center gap-4">
                {CCAAS_PRESETS && CCAAS_PRESETS.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsPresetOpen(!isPresetOpen)}
                      className={`flex items-center gap-1.5 text-[11px] font-bold transition-all uppercase tracking-wider ${
                        isPresetOpen ? "text-[#ec4899]" : "text-slate-500 dark:text-[#71717a] hover:text-[#ec4899]"
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      Header Templates
                    </button>

                    {isPresetOpen && (
                      <>
                        <div className="fixed inset-0 z-[120]" onClick={() => setIsPresetOpen(false)}></div>
                        <div className="absolute right-0 mt-3 w-56 bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#3f3f46] rounded-lg shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.9)] z-[130] py-1 animate-in fade-in zoom-in-95 duration-150">
                          <div className="px-3 py-1.5 border-b border-slate-100 dark:border-[#27272a] mb-1">
                            <span className="text-[9px] text-slate-500 dark:text-[#52525b] uppercase font-black tracking-[0.2em]">Select CCaaS</span>
                          </div>
                          <div className="max-h-64 overflow-y-auto custom-scrollbar">
                            {CCAAS_PRESETS.map((preset: any) => (
                              <button
                                key={preset.id}
                                onClick={() => {
                                  handleLoadPreset(preset.headers);
                                  setIsPresetOpen(false);
                                }}
                                className="w-full text-left px-4 py-2.5 text-[11px] font-['JetBrains_Mono'] text-slate-600 dark:text-[#a1a1aa] hover:text-[#ec4899] dark:hover:text-white hover:bg-[#ec4899]/10 transition-colors uppercase tracking-wide border-b border-slate-100 dark:border-[#27272a]/30 last:border-0"
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                <button
                  onClick={() => setShowInvitePaste(!showInvitePaste)}
                  className={`text-[11px] font-bold transition-colors flex items-center gap-1.5 uppercase tracking-wider ${
                    showInvitePaste ? "text-slate-900 dark:text-[#f4f4f5]" : "text-slate-500 hover:text-slate-800 dark:text-[#71717a] dark:hover:text-[#a1a1aa]"
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  Import Headers
                </button>

                <button
                  onClick={() => setCustomHeaders((prev) => [...prev, { id: Date.now(), key: "", value: "" }])}
                  className="text-[11px] font-bold text-[#ec4899] hover:text-[#db2777] transition-colors flex items-center gap-1 uppercase tracking-wider"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                  </svg>
                  Add Header
                </button>
              </div>
            </div>

            {showInvitePaste && (
              <div className="mb-3 p-3 bg-slate-50 dark:bg-[#09090b] border border-slate-300 dark:border-[#3f3f46] rounded-xl border-dashed animate-in fade-in slide-in-from-top-1 duration-200">
                <textarea
                  placeholder="Paste JSON payload or raw SIP INVITE here... (Auto-extracts X- & P- headers)"
                  value={inviteText}
                  onChange={(e) => setInviteText(e.target.value)}
                  className="w-full h-24 bg-transparent text-[12px] font-['JetBrains_Mono'] text-slate-700 dark:text-[#a1a1aa] outline-none resize-none custom-scrollbar mb-2 placeholder-slate-400 dark:placeholder-[#52525b]"
                />
                <div className="flex justify-end gap-2 border-t border-slate-200 dark:border-[#27272a] pt-2">
                  <button onClick={() => setShowInvitePaste(false)} className="px-3 py-1.5 text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:text-[#71717a] dark:hover:text-[#f4f4f5] transition-colors uppercase tracking-wider">Cancel</button>
                  <button onClick={handleExtractHeaders} disabled={!inviteText.trim()} className="px-4 py-1.5 bg-[#ec4899] hover:bg-[#db2777] text-white text-[11px] font-bold rounded-md transition-all uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed shadow-sm">Extract X/P Headers</button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {customHeaders.length === 0 ? (
                <div className="text-[12px] text-slate-500 dark:text-[#71717a] italic px-2 py-1 bg-slate-100 dark:bg-[#09090b]/50 rounded-lg border border-dashed border-slate-300 dark:border-[#3f3f46] text-center">
                  No custom headers added.
                </div>
              ) : (
                customHeaders.map((header) => {
                  const cleanKey = header.key.trim();
                  const variableSnippet = cleanKey ? `{{sip_headers.SipHeader_${cleanKey}}}` : "";

                  return (
                    <div key={header.id} className="group/row animate-in fade-in slide-in-from-left-2 duration-200">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 flex bg-white dark:bg-[#09090b] border border-slate-300 dark:border-[#3f3f46] focus-within:border-[#ec4899] focus-within:shadow-[0_0_0_2px_rgba(236,72,153,0.15)] rounded-lg transition-all relative shadow-sm dark:shadow-none">
                          <div className="w-[60%] relative group/key border-r border-slate-300 dark:border-[#3f3f46]">
                            <input
                              type="text"
                              placeholder="Header Key"
                              value={header.key}
                              onChange={(e) => setCustomHeaders((prev) => prev.map((h) => (h.id === header.id ? { ...h, key: e.target.value } : h)))}
                              className={`w-full py-2.5 pl-3 text-[13px] bg-transparent text-slate-900 dark:text-[#f4f4f5] outline-none placeholder-slate-400 dark:placeholder-[#71717a] truncate ${header.key.trim() ? "pr-[100px]" : "pr-3"}`}
                            />

                            {header.key.trim() && (
                              <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover/key:opacity-100 z-[100] flex items-center">
                                <div className="relative group/btn flex justify-center">
                                  <button
                                    onClick={(e) => {
                                      e.preventDefault();
                                      navigator.clipboard.writeText(variableSnippet);
                                      setCopiedId(header.id);
                                      addLog(`Variable copied: ${variableSnippet}`);
                                      setTimeout(() => setCopiedId(null), 2000);
                                    }}
                                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-[9px] font-bold tracking-wider transition-all ${
                                      copiedId === header.id ? "bg-[rgba(16,185,129,0.1)] text-[#10b981] border border-[rgba(16,185,129,0.25)]" : "bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#3f3f46] text-slate-500 dark:text-[#a1a1aa] hover:text-slate-900 dark:hover:text-[#f4f4f5] hover:border-[#ec4899] hover:bg-[rgba(236,72,153,0.05)]"
                                    }`}
                                  >
                                    {copiedId === header.id ? (
                                      <><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>COPIED</>
                                    ) : (
                                      <><span className="font-['JetBrains_Mono'] text-[#ec4899] font-black leading-none">{`{ }`}</span>COPY VAR</>
                                    )}
                                  </button>

                                  {copiedId !== header.id && (
                                    <div className="absolute bottom-full mb-2 pointer-events-none opacity-0 group-hover/btn:opacity-100 transition-opacity duration-150 z-[110]">
                                      <div className="bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#3f3f46] shadow-xl rounded-lg px-3 py-2 whitespace-nowrap flex items-center justify-center transition-colors">
                                        <code className="text-[11px] font-['JetBrains_Mono'] text-slate-600 dark:text-[#a1a1aa]">
                                          {"{{"}sip_headers.SipHeader_<span className="text-[#ec4899]">{cleanKey}</span>{"}}"}
                                        </code>
                                      </div>
                                      <div className="w-2.5 h-2.5 bg-white dark:bg-[#18181b] border-r border-b border-slate-200 dark:border-[#3f3f46] rotate-45 absolute -bottom-1.5 left-1/2 -translate-x-1/2 transition-colors"></div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                          <input
                            type="text"
                            placeholder="Value"
                            value={header.value}
                            onChange={(e) => setCustomHeaders((prev) => prev.map((h) => (h.id === header.id ? { ...h, value: e.target.value } : h)))}
                            className="w-[40%] px-3 py-2.5 text-[13px] bg-transparent text-slate-900 dark:text-[#f4f4f5] outline-none placeholder-slate-400 dark:placeholder-[#71717a]"
                          />
                        </div>
                        <button onClick={() => setCustomHeaders((prev) => prev.filter((h) => h.id !== header.id))} className="p-2 text-slate-400 dark:text-[#71717a] hover:text-[#ef4444] hover:bg-red-50 dark:hover:bg-[#ef4444]/10 rounded-lg transition-all opacity-0 group-hover/row:opacity-100 flex-shrink-0">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-6 mb-2">
            <div className="flex justify-between items-end mb-2.5">
              <label className="block text-[12px] text-slate-500 dark:text-[#a1a1aa] font-medium ml-1">Transport Protocol</label>
              <span className={`text-[10px] font-bold uppercase tracking-widest transition-colors duration-300 ${useTls ? "text-[#ec4899]" : "text-slate-500 dark:text-[#a1a1aa]"}`}>{useTls ? "Encrypted" : "Standard"}</span>
            </div>

            <div className="relative flex w-full bg-slate-100 dark:bg-[#09090b] border border-slate-200 dark:border-[#27272a] rounded-xl p-1 shadow-inner dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]">
              <div className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg transition-all duration-300 ease-out ${useTls ? "left-[calc(50%+2px)] bg-gradient-to-b from-[#ec4899]/20 to-[#db2777]/10 border border-[#ec4899]/30 shadow-[0_0_12px_rgba(236,72,153,0.15)]" : "left-1 bg-white dark:bg-[#27272a] border border-slate-200/80 dark:border-[#3f3f46] shadow"}`}></div>
              <button type="button" onClick={() => setUseTls(false)} className={`relative z-10 flex-1 py-2.5 text-[13px] font-semibold flex justify-center items-center gap-2 transition-colors duration-300 ${!useTls ? "text-slate-900 dark:text-white" : "text-slate-500 hover:text-slate-700 dark:text-[#71717a] dark:hover:text-[#a1a1aa]"}`}>
                {!useTls ? (
                  <svg className="w-3.5 h-3.5 text-slate-700 dark:text-[#d4d4d8]" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a5 5 0 00-5 5v2a2 2 0 00-2 2v5a2 2 0 002 2h10a2 2 0 002-2v-5a2 2 0 00-2-2H7V7a3 3 0 015.905-.75 1 1 0 001.937-.5A5.002 5.002 0 0010 2z" /></svg>
                ) : (
                  <svg className="w-3.5 h-3.5 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                )}
                UDP
              </button>
              <button type="button" onClick={() => setUseTls(true)} className={`relative z-10 flex-1 py-2.5 text-[13px] font-semibold flex justify-center items-center gap-2 transition-colors duration-300 ${useTls ? "text-[#ec4899]" : "text-slate-500 hover:text-slate-700 dark:text-[#71717a] dark:hover:text-[#a1a1aa]"}`}>
                {useTls ? (
                  <svg className="w-3.5 h-3.5 text-[#ec4899]" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" /></svg>
                ) : (
                  <svg className="w-3.5 h-3.5 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                )}
                TLS
              </button>
            </div>
          </div>
        </div>
      )}

      {!isCallActive && (
        <button
          onClick={handleCall}
          disabled={isDialDisabled}
          className={`w-full relative flex items-center justify-center gap-2.5 px-8 py-3.5 text-[15px] font-bold rounded-xl transition-all duration-200 mt-5 ${
            isDialDisabled
              ? "bg-slate-100 dark:bg-[#18181b] text-slate-400 dark:text-[#52525b] border border-slate-200 dark:border-[#27272a] shadow-none cursor-not-allowed"
              : "bg-[#f472b6] dark:bg-[#ec4899] text-white border border-[#f472b6] dark:border-[#be185d] shadow-sm dark:shadow-[0_8px_20px_-6px_rgba(236,72,153,0.5),inset_0_1px_0_rgba(255,255,255,0.25)] hover:bg-[#ec4899] dark:hover:bg-[#db2777] hover:border-[#ec4899] dark:hover:border-[#db2777] hover:shadow-md dark:hover:shadow-[0_12px_25px_-4px_rgba(236,72,153,0.6),inset_0_1px_0_rgba(255,255,255,0.35)] hover:-translate-y-[1px] active:scale-[0.98] active:translate-y-0"
          }`}
        >
          {isDialing ? (
            <><svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg><span className="tracking-wide">Dialing...</span></>
          ) : (
            <>
              {dialMode === "PSTN" ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>
              )}
              <span className="tracking-wide">{dialMode === "PSTN" ? "Dial Number" : "Dial SIP Trunk"}</span>
            </>
          )}
        </button>
      )}
    </div>
  );
};