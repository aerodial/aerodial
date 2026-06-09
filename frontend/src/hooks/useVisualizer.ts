import { useEffect, useRef } from "react";

export function useVisualizer(
  localStream: MediaStream | null,
  remoteStream: MediaStream | null,
  isActive: boolean,
) {
  const localCanvasRef = useRef<HTMLCanvasElement>(null);
  const remoteCanvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!isActive || (!localStream && !remoteStream)) {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed")
        audioCtxRef.current.close();
      audioCtxRef.current = null;

      [localCanvasRef, remoteCanvasRef].forEach((ref) => {
        const ctx = ref.current?.getContext("2d");
        if (ctx && ref.current) {
          ctx.fillStyle = "rgb(24, 24, 24)";
          ctx.fillRect(0, 0, ref.current.width, ref.current.height);
          ctx.fillStyle = "rgb(100, 100, 100)";
          ctx.fillRect(0, ref.current.height / 2, ref.current.width, 2);
        }
      });
      return;
    }

    // Reuse an existing context if it's still usable; only create a new one
    // when none exists or the previous one was closed.
    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new (
        window.AudioContext || (window as any).webkitAudioContext
      )();
    }
    const audioCtx = audioCtxRef.current;

    const createAnalyser = (stream: MediaStream | null) => {
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      if (stream && stream.getTracks().length > 0) {
        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);
      }
      return analyser;
    };

    const localAnalyser = createAnalyser(localStream);
    const remoteAnalyser = createAnalyser(remoteStream);
    const bufferLength = localAnalyser.frequencyBinCount;
    const localData = new Uint8Array(bufferLength);
    const remoteData = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);

      const localCanvas = localCanvasRef.current;
      const remoteCanvas = remoteCanvasRef.current;
      if (!localCanvas || !remoteCanvas) return;

      const localCtx = localCanvas.getContext("2d");
      const remoteCtx = remoteCanvas.getContext("2d");
      if (!localCtx || !remoteCtx) return;

      localAnalyser.getByteFrequencyData(localData);
      remoteAnalyser.getByteFrequencyData(remoteData);

      const barWidth = (localCanvas.width / bufferLength) * 2.5;

      localCtx.fillStyle = "rgb(24, 24, 24)";
      localCtx.fillRect(0, 0, localCanvas.width, localCanvas.height);
      let xLocal = 0;
      for (let i = 0; i < bufferLength; i++) {
        const barHeight = localData[i] / 2;
        localCtx.fillStyle = `rgb(50, 150, ${barHeight + 100})`;
        localCtx.fillRect(
          xLocal,
          localCanvas.height - barHeight,
          barWidth,
          barHeight,
        );
        xLocal += barWidth + 1;
      }

      remoteCtx.fillStyle = "rgb(24, 24, 24)";
      remoteCtx.fillRect(0, 0, remoteCanvas.width, remoteCanvas.height);
      let xRemote = 0;
      for (let i = 0; i < bufferLength; i++) {
        const barHeight = remoteData[i] / 2;
        remoteCtx.fillStyle = `rgb(${barHeight + 100}, 50, 150)`;
        remoteCtx.fillRect(
          xRemote,
          remoteCanvas.height - barHeight,
          barWidth,
          barHeight,
        );
        xRemote += barWidth + 1;
      }
    };

    draw();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      // Don't close the AudioContext here — the !isActive branch above handles
      // closure. Closing on every dep change would force a new context (and
      // user gesture) for the next call.
    };
  }, [isActive, localStream, remoteStream]);

  return { localCanvasRef, remoteCanvasRef };
}
