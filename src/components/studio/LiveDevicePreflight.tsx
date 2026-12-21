import { useEffect, useRef, useState } from "react";
import { AlertCircle, Camera, Mic, MonitorUp, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type CheckState = "PASS" | "WAITING" | "BLOCKED";

export function LiveDevicePreflight() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStream = useRef<MediaStream | null>(null);
  const screenStream = useRef<MediaStream | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const animationFrame = useRef<number | null>(null);
  const [status, setStatus] = useState<"idle" | "ready" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [cameraId, setCameraId] = useState("");
  const [microphoneId, setMicrophoneId] = useState("");
  const [micLevel, setMicLevel] = useState(0);
  const [screenSharing, setScreenSharing] = useState(false);

  const stopTracks = () => {
    if (animationFrame.current !== null) cancelAnimationFrame(animationFrame.current);
    animationFrame.current = null;
    screenStream.current?.getTracks().forEach(track => track.stop());
    cameraStream.current?.getTracks().forEach(track => track.stop());
    screenStream.current = null;
    cameraStream.current = null;
    void audioContext.current?.close().catch(() => undefined);
    audioContext.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const refreshDevices = async () => {
    const devices = await navigator.mediaDevices.enumerateDevices();
    setCameras(devices.filter(device => device.kind === "videoinput"));
    setMicrophones(devices.filter(device => device.kind === "audioinput"));
  };

  const startTest = async (nextCamera = cameraId, nextMicrophone = microphoneId) => {
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera and microphone access requires HTTPS or localhost in a supported browser.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: nextCamera ? { deviceId: { exact: nextCamera } } : true,
        audio: nextMicrophone ? { deviceId: { exact: nextMicrophone } } : true,
      });
      stopTracks();
      setScreenSharing(false);
      cameraStream.current = stream;
      setCameraId(stream.getVideoTracks()[0]?.getSettings().deviceId ?? nextCamera);
      setMicrophoneId(stream.getAudioTracks()[0]?.getSettings().deviceId ?? nextMicrophone);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      await refreshDevices();
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack && window.AudioContext) {
        const context = new AudioContext();
        audioContext.current = context;
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        context.createMediaStreamSource(stream).connect(analyser);
        const samples = new Uint8Array(analyser.frequencyBinCount);
        const measure = () => {
          analyser.getByteTimeDomainData(samples);
          const rms = Math.sqrt(samples.reduce((sum, sample) => sum + (sample - 128) ** 2, 0) / samples.length);
          setMicLevel(Math.min(100, Math.round(rms * 2.5)));
          animationFrame.current = requestAnimationFrame(measure);
        };
        void context.resume().catch(() => undefined);
        measure();
      }
      setStatus("ready");
      setError(null);
    } catch (cause) {
      setStatus("error");
      setError(cause instanceof Error ? cause.message : "Device access could not be started.");
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => { void startTest(); }, 0);
    return () => {
      window.clearTimeout(timer);
      stopTracks();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startScreenPreview = async () => {
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) throw new Error("Screen sharing is not supported by this browser.");
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      screenStream.current = display;
      if (videoRef.current) {
        videoRef.current.srcObject = display;
        await videoRef.current.play().catch(() => undefined);
      }
      setScreenSharing(true);
      display.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (screenStream.current !== display) return;
        screenStream.current = null;
        setScreenSharing(false);
        if (videoRef.current) videoRef.current.srcObject = cameraStream.current;
      }, { once: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Screen preview could not be started.");
    }
  };

  const cameraTrack = cameraStream.current?.getVideoTracks()[0];
  const microphoneTrack = cameraStream.current?.getAudioTracks()[0];
  const checks: Array<{ label: string; state: CheckState }> = [
    { label: "Camera working", state: cameraTrack?.readyState === "live" ? "PASS" : "WAITING" },
    { label: "Microphone working", state: microphoneTrack?.readyState === "live" ? "PASS" : "WAITING" },
    { label: "Network stable", state: typeof navigator !== "undefined" && navigator.onLine ? "PASS" : "BLOCKED" },
    { label: "Upload bandwidth sufficient", state: "BLOCKED" },
    { label: "Media engine connected", state: "BLOCKED" },
    { label: "Audio detected", state: micLevel > 2 ? "PASS" : "WAITING" },
    { label: "Video detected", state: cameraTrack?.readyState === "live" && Boolean(videoRef.current?.videoWidth) ? "PASS" : "WAITING" },
    { label: "Stream destination ready", state: "BLOCKED" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Camera className="h-5 w-5" /> Camera, microphone & screen preflight</CardTitle>
        <CardDescription>Camera and microphone permission is requested when Studio opens. Screen preview requires a separate browser action. Everything here stays local and is not sent to viewers.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(240px,1fr)]">
          <div className="overflow-hidden rounded-lg bg-black">
            <video ref={videoRef} autoPlay muted playsInline className="aspect-video w-full object-contain" aria-label="Private local camera or screen preview" />
          </div>
          <div className="space-y-3">
            <label className="block space-y-1 text-sm"><span>Camera</span>
              <select className="w-full rounded-md border bg-background p-2" value={cameraId} onChange={event => void startTest(event.target.value, microphoneId)}>
                <option value="">Default camera</option>{cameras.map(device => <option key={device.deviceId} value={device.deviceId}>{device.label || "Camera"}</option>)}
              </select>
            </label>
            <label className="block space-y-1 text-sm"><span>Microphone</span>
              <select className="w-full rounded-md border bg-background p-2" value={microphoneId} onChange={event => void startTest(cameraId, event.target.value)}>
                <option value="">Default microphone</option>{microphones.map(device => <option key={device.deviceId} value={device.deviceId}>{device.label || "Microphone"}</option>)}
              </select>
            </label>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground"><span className="flex items-center gap-2"><Mic className="h-3.5 w-3.5" /> Microphone input</span><span>{micLevel}%</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: micLevel + "%" }} /></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => void startScreenPreview()} disabled={screenSharing}><MonitorUp className="mr-2 h-4 w-4" />Preview screen</Button>
              {screenSharing && <Button type="button" size="sm" variant="ghost" onClick={() => { screenStream.current?.getTracks().forEach(track => track.stop()); screenStream.current = null; setScreenSharing(false); if (videoRef.current) videoRef.current.srcObject = cameraStream.current; }}>Stop screen preview</Button>}
              <Button type="button" size="sm" variant="outline" onClick={() => void startTest()}>Retry devices</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => { stopTracks(); setStatus("idle"); setMicLevel(0); setScreenSharing(false); }}>Stop preview</Button>
            </div>
          </div>
        </div>
        {error && <p role="alert" className="flex items-start gap-2 text-sm text-destructive"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
        <div className="rounded-lg border p-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><span className="flex items-center gap-2 text-sm font-medium"><ShieldCheck className="h-4 w-4" /> Private preflight checklist</span><Badge variant="outline">Local only · not broadcasting</Badge></div>
          <div className="grid gap-2 sm:grid-cols-2">
            {checks.map(check => <div key={check.label} className="flex items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2 text-xs"><span>{check.label}</span><Badge variant={check.state === "PASS" ? "default" : check.state === "BLOCKED" ? "destructive" : "secondary"}>{check.state}</Badge></div>)}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Upload bandwidth, media-engine connectivity and destination readiness remain blocked until the dedicated DeGame media plane is deployed. A local preview never starts or records a broadcast.</p>
        </div>
        {status === "ready" && <p role="status" className="text-xs text-muted-foreground">Local camera and microphone capture is active.</p>}
      </CardContent>
    </Card>
  );
}
