import { useState, useEffect, useRef, useCallback } from "react";
import * as JsSIP from "jssip";
import type { CallRecord } from "../types";
import type { LogMessage } from "../types";

export function useWebRTC() {
  const [status, setStatus] = useState("Disconnected");
  const [isConnected, setIsConnected] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [isDialing, setIsDialing] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [logs, setLogs] = useState<LogMessage[]>(() => {
    const saved = localStorage.getItem("aerodial_system_logs");
    return saved ? JSON.parse(saved) : [];
  });
  const [audioInputs, setAudioInputs] = useState<MediaDeviceInfo[]>([]);
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedInput, setSelectedInput] = useState<string>("default");
  const [selectedOutput, setSelectedOutput] = useState<string>("default");
  const [networkQuality, setNetworkQuality] = useState<
    "Good" | "Fair" | "Poor" | "Unknown"
  >("Unknown");
  const [wsError, setWsError] = useState(false);
  const statsIntervalRef = useRef<number | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const uaRef = useRef<any>(null);
  const sessionRef = useRef<any>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const callStartTimeRef = useRef<Date | null>(null);
  const currentTargetRef = useRef<string>("");
  const traceIdRef = useRef<string | null>(null);
  const [callHistory, setCallHistory] = useState<CallRecord[]>(() => {
    const saved = localStorage.getItem("aerodial_call_history");
    return saved ? JSON.parse(saved) : [];
  });
  const [isHeld, setIsHeld] = useState(false);
  const ringbackToneRef = useRef<HTMLAudioElement | null>(null);
  const hangupToneRef = useRef<HTMLAudioElement | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const IDLE_DISCONNECT_MS = 5 * 60 * 1000;

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const armIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      idleTimerRef.current = null;
      if (sessionRef.current) return;
      if (uaRef.current) {
        try { uaRef.current.stop(); } catch (e) { console.warn(e); }
      }
      setIsConnected(false);
      setStatus("Idle — click reconnect");
    }, IDLE_DISCONNECT_MS);
  }, [IDLE_DISCONNECT_MS]);
  const [legBCallId, setLegBCallId] = useState<string | null>(null);
  const [isTelemetryConnected, setIsTelemetryConnected] = useState<boolean>(false);

  useEffect(() => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.error(
        "Media Devices API disabled. App must be served over HTTPS or localhost.",
      );
      addLog("ERROR: Microphone access requires HTTPS.");
      return;
    }

    const fetchDevices = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        const devices = await navigator.mediaDevices.enumerateDevices();

        setAudioInputs(devices.filter((d) => d.kind === "audioinput"));
        setAudioOutputs(devices.filter((d) => d.kind === "audiooutput"));

        stream.getTracks().forEach((track) => track.stop());
      } catch (err) {
        console.warn("Could not fetch devices or permission denied:", err);
      }
    };

    fetchDevices();
    navigator.mediaDevices.addEventListener("devicechange", fetchDevices);
    return () =>
      navigator.mediaDevices.removeEventListener("devicechange", fetchDevices);
  }, []);

  useEffect(() => {
    ringbackToneRef.current = new Audio("/sounds/ringback.wav");
    ringbackToneRef.current.loop = true;

    hangupToneRef.current = new Audio("/sounds/hangup.wav");
  }, []);

  const stopRingback = useCallback(() => {
    if (ringbackToneRef.current) {
      ringbackToneRef.current.pause();
      ringbackToneRef.current.currentTime = 0; // Reset to start
    }
  }, []);

  const addLog = useCallback((message: string) => {
    const now = new Date();

    const localTime = now.toLocaleTimeString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });

    setLogs((prev) => {
      const updatedLogs = [...prev, { time: localTime, message }];
      const trimmedLogs = updatedLogs.slice(-100);
      localStorage.setItem("aerodial_system_logs", JSON.stringify(trimmedLogs));
      return trimmedLogs;
    });
  }, []);

  const updateStatus = useCallback(
    (message: string, connected: boolean) => {
      setStatus(message);
      setIsConnected(connected);
      addLog(message);
    },
    [addLog],
  );

  const saveToHistory = (record: Omit<CallRecord, "id" | "date">) => {
    const now = new Date();
    const newRecord: CallRecord = {
      ...record,
      id: now.getTime().toString(),
      timestamp: now.getTime(),
      date: now.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    };

    setCallHistory((prev) => {
      const updated = [newRecord, ...prev];
      const trimmed = updated.slice(0, 200);

      try {
        localStorage.setItem("aerodial_call_history", JSON.stringify(trimmed));
      } catch (e) {
        console.warn("localStorage full, pruning call history...");
        const emergencyPrune = updated.slice(0, 50);
        localStorage.setItem(
          "aerodial_call_history",
          JSON.stringify(emergencyPrune),
        );
        return emergencyPrune;
      }

      return trimmed;
    });
  };

  const clearHistory = () => {
    setCallHistory([]);
    localStorage.removeItem("aerodial_call_history");
    addLog("Call history cleared");
  };

  const deleteHistoryRecord = (id: string) => {
    setCallHistory((prev) => {
      const updated = prev.filter((call) => call.id !== id);
      localStorage.setItem("aerodial_call_history", JSON.stringify(updated));
      return updated;
    });
  };

  useEffect(() => {
    const configHost =
      (window as any).AERODIAL_CONFIG?.ASTERISK_SERVER_IP ||
      window.location.hostname;
    const sipPassword =
      (window as any).AERODIAL_CONFIG?.SIP_PASSWORD || "default_pass";
    const wsPort =
      (window as any).AERODIAL_CONFIG?.ASTERISK_WS_PORT || "8089";

    const currentDomain = window.location.hostname;

    const socket = new JsSIP.WebSocketInterface(`wss://${configHost}:${wsPort}/ws`);
    const config = {
      sockets: [socket],
      uri: `sip:agent@${currentDomain}`,
      password: sipPassword,
      display_name: "Agent",
    };

    JsSIP.debug.enable("JsSIP:*");
    const ua = new JsSIP.UA(config);
    uaRef.current = ua;

    ua.on("connected", () => {
      updateStatus("Connected to Asterisk", true);
      setWsError(false);
    });
    ua.on("disconnected", (e: any) => {
      updateStatus("Disconnected from Asterisk", false);
      if (e.error) {
        setWsError(true);
      }
    });
    ua.on("registered", () => {
      updateStatus("Registered and Ready", true);
      armIdleTimer();
    });
    ua.on("registrationFailed", (e: any) =>
      updateStatus("Registration Failed: " + e.cause, false),
    );

    ua.on("newRTCSession", (e: any) => {
      if (e.session.direction === "incoming") {
        addLog("Blocked unexpected inbound call.");
        e.session.terminate({ status_code: 486, reason_phrase: "Busy Here" });
      }
    });

    ua.start();
    return () => {
      clearIdleTimer();
      ua.stop();
    };
  }, [addLog, updateStatus, armIdleTimer, clearIdleTimer]);

  const checkTelemetryStatus = useCallback(async () => {
    const telemetryUrl = (window as any).AERODIAL_CONFIG?.TELEMETRY_URL;
    
    // Skip check if telemetry is not configured
    if (!telemetryUrl) {
      setIsTelemetryConnected(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    try {
      const randomBuster = new Date().getTime();
      await fetch(`${telemetryUrl}/?ping=${randomBuster}`, {
        mode: "no-cors",
        cache: "no-store",
        signal: controller.signal,
      });

      setIsTelemetryConnected(true);
    } catch (error) {
      setIsTelemetryConnected(false);
    } finally {
      clearTimeout(timeoutId);
    }
  }, []);

  useEffect(() => {
    checkTelemetryStatus();
    const interval = setInterval(checkTelemetryStatus, 10000);
    return () => clearInterval(interval);
  }, [checkTelemetryStatus]);

  const handlePeerConnection = (pc: RTCPeerConnection) => {
    pc.ontrack = (event) => {
      addLog(`Remote track received: ${event.track.kind}`);

      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
      }

      const senders = pc.getSenders();
      const localTracks = senders
        .map((s) => s.track)
        .filter((t): t is MediaStreamTrack => t !== null);
      if (localTracks.length > 0) {
        setLocalStream(new MediaStream(localTracks));
      }
    };
  };

  const startStatsPolling = (pc: RTCPeerConnection) => {
    if (statsIntervalRef.current)
      window.clearInterval(statsIntervalRef.current);

    let lastPacketsReceived = 0;
    let lastPacketsLost = 0;

    statsIntervalRef.current = window.setInterval(async () => {
      if (!pc || pc.signalingState === "closed") {
        if (statsIntervalRef.current)
          window.clearInterval(statsIntervalRef.current);
        return;
      }

      try {
        const stats = await pc.getStats();
        let currentPacketsReceived = 0;
        let currentPacketsLost = 0;
        let jitter = 0;

        stats.forEach((report) => {
          if (report.type === "inbound-rtp" && report.kind === "audio") {
            currentPacketsReceived = report.packetsReceived || 0;
            currentPacketsLost = report.packetsLost || 0;
            jitter = report.jitter || 0;
          }
        });

        const diffReceived = currentPacketsReceived - lastPacketsReceived;
        const diffLost = currentPacketsLost - lastPacketsLost;

        if (diffReceived > 0) {
          const lossRate = diffLost / (diffReceived + diffLost);
          const jitterMs = jitter * 1000;

          if (lossRate > 0.05 || jitterMs > 30) {
            setNetworkQuality("Poor");
          } else if (lossRate > 0.01 || jitterMs > 10) {
            setNetworkQuality("Fair");
          } else {
            setNetworkQuality("Good");
          }
        }

        lastPacketsReceived = currentPacketsReceived;
        lastPacketsLost = currentPacketsLost;
      } catch (err) {
        console.warn("Failed to get WebRTC stats", err);
      }
    }, 2000);
  };

  const resetCall = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setIsRecording(false);
    setIsCallActive(false);
    setIsDialing(false);
    setIsMuted(false);
    setIsHeld(false);
    setLocalStream(null);
    setRemoteStream(null);
    setLegBCallId(null);
    sessionRef.current = null;
    callStartTimeRef.current = null;

    if (statsIntervalRef.current)
      window.clearInterval(statsIntervalRef.current);
    setNetworkQuality("Unknown");

    if (
      uaRef.current &&
      typeof uaRef.current.isRegistered === "function" &&
      uaRef.current.isRegistered()
    ) {
      armIdleTimer();
    }
  };

  const calculateDuration = (startTime: Date) => {
    const endTime = new Date();
    const diffMs = endTime.getTime() - startTime.getTime();
    const totalSeconds = Math.floor(diffMs / 1000);

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    }
    return `${minutes}m ${seconds}s`;
  };

  const sendDTMF = (tone: string) => {
    if (sessionRef.current) {
      try {
        sessionRef.current.sendDTMF(tone);
        addLog(`Sent DTMF Tone: ${tone}`);
      } catch (error) {
        console.error("DTMF Error:", error);
        addLog(`Failed to send DTMF: ${tone}`);
      }
    } else {
      addLog("Cannot send DTMF: No active session");
    }
  };

  const makeCall = (
    targetUri: string,
    isTls: boolean,
    headers: Record<string, string>,
  ) => {
    if (!uaRef.current || !targetUri) return;

    clearIdleTimer();

    const exten = targetUri.split("@")[0];
    const transport = isTls ? "tls" : "udp";

    currentTargetRef.current = targetUri;

    const customHeaders = [
      `X-Transport-Preference: ${transport}`,
      `X-Target-URI: ${targetUri}`,
    ];

    const validKeys: string[] = [];

    for (const [key, value] of Object.entries(headers)) {
      const cleanKey = key.trim();
      // Reject keys containing CR/LF/colon to prevent SIP header injection.
      if (/[\r\n:]/.test(cleanKey)) continue;
      const upperKey = cleanKey.toUpperCase();
      if (
        upperKey.startsWith("X-") ||
        upperKey.startsWith("P-") ||
        upperKey === "USER-TO-USER"
      ) {
        validKeys.push(cleanKey);
        const safeValue = encodeURIComponent(value.trim());
        customHeaders.push(`${cleanKey}: ${safeValue}`);
      }
    }

    if (validKeys.length > 0) {
      customHeaders.push(`X-Pass-Headers: ${validKeys.join(",")}`);
    }

    const options = {
      mediaConstraints: {
        audio: {
          deviceId:
            selectedInput !== "default" ? { exact: selectedInput } : undefined,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000,
          channelCount: 1,
        },
        video: false,
      },
      extraHeaders: customHeaders,
      eventHandlers: {
        sending: (e: any) => {
          const nativeCallId =
            e.request.call_id || e.request.getHeader("Call-ID");

          if (nativeCallId) {
            setLegBCallId(nativeCallId);
            traceIdRef.current = nativeCallId;
            console.log("TRACKING CALL-ID:", nativeCallId);
            addLog(`Tracking ID: ${nativeCallId}`);
          }
        },

        progress: () => {
          addLog("Call is ringing...");
        },

        accepted: () => {
          stopRingback();
          addLog("SIP answered. Establishing secure audio...");
        },

        confirmed: () => addLog("Call confirmed"),

        ended: () => {
          stopRingback();
          hangupToneRef.current
            ?.play()
            .catch((err) => console.warn("Audio blocked:", err));

          let duration = "0s";
          if (callStartTimeRef.current) {
            duration = calculateDuration(callStartTimeRef.current);
            addLog(`Call ended. Duration: ${duration}`);
            callStartTimeRef.current = null;
          } else {
            addLog("Call ended");
          }

          const legAId =
            sessionRef.current?.request?.getHeader("Call-ID") ||
            sessionRef.current?.id?.slice(0, 20);

          saveToHistory({
            target: currentTargetRef.current,
            duration,
            status: "Completed",
            direction: "Outbound",
            transport: transport.toUpperCase(),
            traceId: traceIdRef.current || legAId || undefined,
            headers: headers,
          });
          traceIdRef.current = null;
          resetCall();
        },

        failed: (e: any) => {
          stopRingback();
          hangupToneRef.current
            ?.play()
            .catch((err) => console.warn("Audio blocked:", err));

          const legAId =
            sessionRef.current?.request?.getHeader("Call-ID") ||
            sessionRef.current?.id?.slice(0, 20);

          saveToHistory({
            target: currentTargetRef.current,
            duration: "0s",
            status: "Failed",
            direction: "Outbound",
            transport: transport.toUpperCase(),
            traceId: traceIdRef.current || legAId || undefined,
            headers: headers,
          });

          traceIdRef.current = null;
          addLog("Call failed: " + e.cause);
          resetCall();
        },

        peerconnection: (e: any) => {
          handlePeerConnection(e.peerconnection);
          e.peerconnection.addEventListener("iceconnectionstatechange", () => {
            const state = e.peerconnection.iceConnectionState;

            if (state === "connected" || state === "completed") {
              setIsDialing(false);
              setIsCallActive(true);

              if (!callStartTimeRef.current) {
                addLog("Secure audio established. Call is live!");
                callStartTimeRef.current = new Date();
                startStatsPolling(e.peerconnection); // Start network stats
              }
            }
          });
        },
      },
    };

    addLog(`Calling ${exten} (Transport: ${transport.toUpperCase()})...`);
    setIsDialing(true);
    ringbackToneRef.current
      ?.play()
      .catch((err) => console.warn("Audio blocked by browser:", err));

    const configHost =
      (window as any).AERODIAL_CONFIG?.ASTERISK_SERVER_IP ||
      window.location.hostname;

    sessionRef.current = uaRef.current.call(
      `sip:${exten}@${configHost}`,
      options,
    );
  };

  const reconnectSIP = useCallback(() => {
    if (uaRef.current) {
      addLog("Attempting to reconnect to Asterisk...");
      setStatus("Reconnecting...");
      setIsConnected(false);
      clearIdleTimer();

      uaRef.current.stop();

      setTimeout(() => {
        if (uaRef.current) {
          uaRef.current.start();
        }
      }, 500);
    }
  }, [addLog, clearIdleTimer]);

  const hangupCall = () => {
    if (sessionRef.current) {
      sessionRef.current.terminate();
    } else {
      stopRingback();
      hangupToneRef.current?.play().catch((e) => console.warn(e));
      resetCall();
    }
  };

  const toggleMute = () => {
    if (sessionRef.current) {
      const newMutedState = !isMuted;
      setIsMuted(newMutedState);
      if (newMutedState) {
        sessionRef.current.mute({ audio: true, video: false });
        addLog("Microphone Muted");
      } else {
        sessionRef.current.unmute({ audio: true, video: false });
        addLog("Microphone Unmuted");
      }
    }
  };

  const toggleHold = () => {
    if (sessionRef.current) {
      const newHeldState = !isHeld;
      setIsHeld(newHeldState);

      if (newHeldState) {
        sessionRef.current.hold({ useMic: false, useCamera: false });
        addLog("Call placed on Hold");
      } else {
        sessionRef.current.unhold({ useMic: true, useCamera: false });
        addLog("Call resumed from Hold");
      }
    }
  };

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      setIsRecording(false);
      addLog("Recording stopped and saved.");
    } else {
      if (!localStream || !remoteStream) {
        addLog("Cannot record: Missing audio streams.");
        return;
      }

      try {
        const AudioContext =
          window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioContext();
        audioContextRef.current = audioCtx;

        const dest = audioCtx.createMediaStreamDestination();
        const localSource = audioCtx.createMediaStreamSource(localStream);
        const remoteSource = audioCtx.createMediaStreamSource(remoteStream);

        localSource.connect(dest);
        remoteSource.connect(dest);

        const recorder = new MediaRecorder(dest.stream);
        mediaRecorderRef.current = recorder;
        recordedChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) recordedChunksRef.current.push(e.data);
        };

        recorder.onstop = () => {
          const now = new Date();

          const dateStr = now
            .toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
            .replace(/ /g, "-");

          const timeStr = now
            .toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            })
            .replace(/:/g, "-")
            .replace(/ /g, ""); // Removes the space before AM/PM
          const blob = new Blob(recordedChunksRef.current, {
            type: "audio/webm",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          document.body.appendChild(a);
          a.style.display = "none";
          a.href = url;
          a.download = `aerodial_call_rec_${dateStr}_${timeStr}.webm`;
          a.click();
          URL.revokeObjectURL(url);
          document.body.removeChild(a);
        };

        recorder.start();
        setIsRecording(true);
        addLog("Call recording started...");
      } catch (err) {
        console.error("Recording error:", err);
        addLog("Failed to start recording.");
      }
    }
  }, [isRecording, localStream, remoteStream, addLog]);

  const clearLogs = () => {
    setLogs([]);
    localStorage.removeItem("aerodial_system_logs");
  };

  return {
    status,
    isConnected,
    isCallActive,
    isDialing,
    isMuted,
    isHeld,
    isRecording,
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
    wsError,
    reconnectSIP,
    checkTelemetryStatus,
    isTelemetryConnected,
  };
}
