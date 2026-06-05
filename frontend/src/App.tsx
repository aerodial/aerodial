import { useState, useEffect } from "react";

import type { CallRecord } from "./types";
import type { HeaderField } from "./types";

import { useWebRTC } from "./hooks/useWebRTC";
import { useVisualizer } from "./hooks/useVisualizer";
import { CallHistory } from "./components/CallHistory";
import { SystemLogs } from "./components/SystemLogs";
import { Header } from "./components/Header";
import { ActiveCall } from "./components/ActiveCall";
import { DialerForm } from "./components/DialerForm";

export default function App() {
  const {
    status,
    isConnected,
    isCallActive,
    isDialing,
    isMuted,
    isHeld,
    isRecording,
    isTelemetryConnected,
    logs,
    localStream,
    remoteStream,
    callHistory,
    sendDTMF,
    makeCall,
    hangupCall,
    toggleMute,
    toggleHold,
    toggleRecording,
    clearLogs,
    clearHistory,
    deleteHistoryRecord,
    remoteAudioRef,
    audioInputs,
    audioOutputs,
    selectedInput,
    setSelectedInput,
    selectedOutput,
    setSelectedOutput,
    networkQuality,
    legBCallId,
    addLog,
    reconnectSIP,
    checkTelemetryStatus,
  } = useWebRTC();

  const { localCanvasRef, remoteCanvasRef } = useVisualizer(
    localStream,
    remoteStream,
    isCallActive,
  );

  const [dialMode, setDialMode] = useState<"PSTN" | "SIP">("PSTN");
  const [pstnNumber, setPstnNumber] = useState("");
  const [domain, setDomain] = useState("");
  const [extension, setExtension] = useState("");
  const [port, setPort] = useState("");
  const [useTls, setUseTls] = useState(false);
  const [customHeaders, setCustomHeaders] = useState<HeaderField[]>([]);
  const [duration, setDuration] = useState(0);
  const [isDarkMode, setIsDarkMode] = useState(true);

  const micOptions = [
    { value: "default", label: "Default System Microphone" },
    ...audioInputs.map((d) => ({
      value: d.deviceId,
      label: d.label || `Microphone (${d.deviceId.slice(0, 5)}...)`,
    })),
  ];

  const speakerOptions = [
    { value: "default", label: "Default System Speaker" },
    ...audioOutputs.map((d) => ({
      value: d.deviceId,
      label: d.label || `Speaker (${d.deviceId.slice(0, 5)}...)`,
    })),
  ];

  const launchHomer = (id: string) => {
    navigator.clipboard.writeText(id);
    addLog(`ID ${id.slice(0, 8)}... copied. Paste into HOMER.`);
    const telemetryUrl = (window as any).AERODIAL_CONFIG?.TELEMETRY_URL || "http://localhost:9080";
    window.open(`${telemetryUrl}/dashboard/home`, "_blank");
  };

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  useEffect(() => {
    let interval: number;

    if (isCallActive) {
      interval = window.setInterval(() => setDuration((d) => d + 1), 1000);
    } else {
      setDuration(0);
    }

    return () => clearInterval(interval);
  }, [isCallActive]);

  useEffect(() => {
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
      remoteAudioRef.current.play().catch((err) => {
        console.error("React Audio Playback Error:", err);
      });
    }
  }, [remoteStream, remoteAudioRef]);

  useEffect(() => {
    const audioEl = remoteAudioRef.current as any;
    if (audioEl && typeof audioEl.setSinkId === "function") {
      audioEl
        .setSinkId(selectedOutput !== "default" ? selectedOutput : "")
        .catch((err: any) => console.error("Error setting speaker:", err));
    }
  }, [selectedOutput, remoteAudioRef]);

  const pstnGatewayDomain = (
    (window as any).AERODIAL_CONFIG?.PSTN_GATEWAY_DOMAIN || ""
  ).trim();

  const isDialDisabled =
    isDialing ||
    (dialMode === "PSTN"
      ? !pstnNumber.trim() || !pstnGatewayDomain
      : !domain.trim());

  const handleLoadCall = (call: CallRecord) => {
    try {
      if (pstnGatewayDomain && call.target.includes(pstnGatewayDomain)) {
        setDialMode("PSTN");
        setPstnNumber(call.target.split("@")[0]);
      } else {
        setDialMode("SIP");
        const [extPart, rest] = call.target.split("@");
        if (rest) {
          const [domPart, portPart] = rest.split(":");
          setExtension(extPart !== "default" ? extPart : "");
          setDomain(domPart);
          if (portPart === "5061") setUseTls(true);
          if (portPart === "5060") setUseTls(false);
          if (portPart)
            setPort(portPart === "5060" || portPart === "5061" ? "" : portPart);
        } else {
          setDomain(call.target);
        }
      }

      if (call.headers && Object.keys(call.headers).length > 0) {
        const restoredHeaders = Object.entries(call.headers).map(
          ([k, v], index) => ({
            id: Date.now() + index,
            key: k,
            value: v as string,
          }),
        );
        setCustomHeaders(restoredHeaders);
      } else {
        setCustomHeaders([]);
      }
    } catch (e) {
      setDomain(call.target);
    }
  };

  const handleCall = () => {
    if (dialMode === "PSTN") {
      if (!pstnGatewayDomain) {
        addLog(
          "⚠️ PSTN_GATEWAY_DOMAIN is not set in .env — PSTN dialing is disabled. Set it and recreate the frontend container.",
        );
        return;
      }
      const cleanNum = pstnNumber.replace(/\s+/g, "");
      const rawTransport = (window as any).AERODIAL_CONFIG?.PSTN_TRANSPORT;
      const transport = typeof rawTransport === "string" ? rawTransport.trim().toLowerCase() : "";
      let isTls: boolean;
      if (transport === "tls") {
        isTls = true;
      } else if (transport === "udp") {
        isTls = false;
      } else {
        if (transport) {
          console.warn(`Unrecognized PSTN_TRANSPORT="${rawTransport}", falling back to UDP.`);
        }
        isTls = false;
      }
      const pstnPort = isTls ? "5061" : "5060";
      const constructedUri = `${cleanNum}@${pstnGatewayDomain}:${pstnPort}`;
      makeCall(constructedUri, isTls, {});
    } else {
      const finalExt = extension.trim() || "default";
      const defaultPort = useTls ? "5061" : "5060";
      const trimmedPort = port.trim();
      if (trimmedPort) {
        const portNum = Number(trimmedPort);
        if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
          addLog(`⚠️ Invalid port "${trimmedPort}". Must be 1–65535.`);
          return;
        }
      }
      const finalPort = trimmedPort || defaultPort;
      const finalDomain = domain.trim();

      const constructedUri = `${finalExt}@${finalDomain}:${finalPort}`;

      const formattedHeaders: Record<string, string> = {};
      customHeaders.forEach((h) => {
        if (h.key.trim()) formattedHeaders[h.key.trim()] = h.value.trim();
      });

      makeCall(constructedUri, useTls, formattedHeaders);
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-[#09090b] min-h-screen pt-10 pb-10 font-['Outfit'] text-slate-900 dark:text-[#f4f4f5] transition-colors duration-300">
      <audio ref={remoteAudioRef} autoPlay controls className="hidden" />
      <div className="max-w-[1250px] mx-auto bg-white dark:bg-[#18181b] p-10 rounded-2xl relative shadow-2xl dark:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.8),0_0_0_1px_#3f3f46] border border-slate-200 dark:border-transparent transition-colors duration-300">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#ec4899] to-transparent rounded-t-2xl" />

        {/* HEADER COMPONENT */}
        <Header
          isDarkMode={isDarkMode}
          setIsDarkMode={setIsDarkMode}
          isTelemetryConnected={isTelemetryConnected}
          isConnected={isConnected}
          status={status}
          onCheckTelemetryStatus={checkTelemetryStatus}
          onReconnectSIP={reconnectSIP}
        />

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* LEFT PANEL */}
          <div className="flex-1 w-full">
            <DialerForm
              dialMode={dialMode}
              setDialMode={setDialMode}
              pstnNumber={pstnNumber}
              setPstnNumber={setPstnNumber}
              domain={domain}
              setDomain={setDomain}
              extension={extension}
              setExtension={setExtension}
              port={port}
              setPort={setPort}
              useTls={useTls}
              setUseTls={setUseTls}
              customHeaders={customHeaders}
              setCustomHeaders={setCustomHeaders}
              selectedInput={selectedInput}
              setSelectedInput={setSelectedInput}
              selectedOutput={selectedOutput}
              setSelectedOutput={setSelectedOutput}
              micOptions={micOptions}
              speakerOptions={speakerOptions}
              isCallActive={isCallActive}
              isDialing={isDialing}
              isDialDisabled={isDialDisabled}
              handleCall={handleCall}
              addLog={addLog}
            />

            {isCallActive && (
              <ActiveCall
                isMuted={isMuted}
                isHeld={isHeld}
                isRecording={isRecording}
                networkQuality={networkQuality}
                duration={duration}
                dialMode={dialMode}
                legBCallId={legBCallId}
                localCanvasRef={localCanvasRef}
                remoteCanvasRef={remoteCanvasRef}
                sendDTMF={sendDTMF}
                toggleRecording={toggleRecording}
                toggleMute={toggleMute}
                toggleHold={toggleHold}
                hangupCall={hangupCall}
                addLog={addLog}
              />
            )}

            <SystemLogs
              logs={logs}
              isDarkMode={isDarkMode}
              onClearLogs={clearLogs}
            />
          </div>

          {/* RIGHT PANEL: Call History */}
          <div className="w-full lg:w-[460px] flex-shrink-0">
            <CallHistory
              callHistory={callHistory}
              clearHistory={clearHistory}
              deleteHistoryRecord={deleteHistoryRecord}
              onLoadCall={handleLoadCall}
              onCopyTrace={(traceId) => {
                navigator.clipboard.writeText(traceId);
                addLog("Trace ID copied to clipboard");
              }}
              onLaunchHomer={launchHomer}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
