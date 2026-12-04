"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Mic, Video, Wifi, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import InvalidRoomCard from "@/components/ui/InvalidRoomCard";
import { api } from "@/lib/api";
import { ENDPOINTS, ROUTES } from "@/constants/routes";
import { isDemoMode } from "@/lib/demo-data";

export default function CheckInPage() {
  const { sessionId } = useParams();
  const router = useRouter();
  const videoRef = useRef(null);

  const [stream, setStream] = useState(null);
  const [micOk, setMicOk] = useState(false);
  const [camOk, setCamOk] = useState(false);
  const [latencyMs, setLatencyMs] = useState(null);
  const [pingStatus, setPingStatus] = useState("checking"); // checking | ok | offline
  const [consent, setConsent] = useState(true);
  const [mediaMessage, setMediaMessage] = useState("Click Test Camera & Mic to preview.");
  const [joining, setJoining] = useState(false);
  const [roomState, setRoomState] = useState("checking"); // checking | valid | invalid
  const [roomError, setRoomError] = useState("");

  useEffect(() => {
    let active = true;
    if (isDemoMode()) {
      if (sessionId !== "demo-session-fullstack") {
        setRoomState("invalid");
        setRoomError("Invalid demo room link. Use demo-session-fullstack or return to your workspace.");
      } else {
        setRoomState("valid");
      }
      return () => {
        active = false;
      };
    }

    api
      .get(ENDPOINTS.SESSIONS.VALIDATE(sessionId))
      .then(() => {
        if (active) setRoomState("valid");
      })
      .catch((err) => {
        if (!active) return;
        setRoomState("invalid");
        setRoomError(err?.message || "Invalid meeting link or room code.");
      });

    return () => {
      active = false;
    };
  }, [sessionId]);

  useEffect(() => {
    let active = true;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
    (async () => {
      try {
        const samples = [];
        for (let i = 0; i < 3; i++) {
          const t0 = performance.now();
          const res = await fetch(`${baseUrl}/health`, { cache: "no-store" });
          if (!res.ok) throw new Error("Health check failed");
          samples.push(performance.now() - t0);
        }
        const avg = Math.max(1, Math.round(samples.reduce((a, b) => a + b, 0) / samples.length));
        if (active) {
          setLatencyMs(avg);
          setPingStatus("ok");
        }
      } catch {
        if (active) {
          setLatencyMs(null);
          setPingStatus("offline");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [stream]);

  const testDevices = async () => {
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(media);
      if (videoRef.current) videoRef.current.srcObject = media;
      setMicOk(media.getAudioTracks().length > 0);
      setCamOk(media.getVideoTracks().length > 0);
      setMediaMessage("Camera and microphone are working properly.");
    } catch {
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
        setStream(audioOnly);
        setMicOk(true);
        setCamOk(false);
        setMediaMessage("Microphone ready (camera unavailable — you can still join).");
      } catch {
        setMediaMessage("No camera/mic granted. You can still join in Coding + Chat mode.");
      }
    }
  };

  const handleJoin = async () => {
    setJoining(true);
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }
    if (!isDemoMode()) {
      try {
        await api.post(
          ENDPOINTS.SESSIONS.CHECKIN(sessionId),
          { micOk, latencyMs: latencyMs ?? 0, consent },
          { timeout: 4000 },
        );
        await api.post(ENDPOINTS.SESSIONS.START(sessionId), {}, { timeout: 4000 });
      } catch (err) {
        if (err?.status === 404 || err?.status === 410 || err?.status === 400) {
          setRoomState("invalid");
          setRoomError(err?.message || "Invalid meeting link or room code.");
          setJoining(false);
          return;
        }
      }
    }
    router.push(ROUTES.CANDIDATE.INTERVIEW(sessionId));
  };

  if (roomState === "checking") {
    return (
      <main className="min-h-screen bg-dot-grid flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center font-mono text-xs uppercase text-mid">
          Validating meeting link...
        </Card>
      </main>
    );
  }

  if (roomState === "invalid") {
    return (
      <InvalidRoomCard
        roomId={sessionId}
        message={roomError}
        backHref={ROUTES.CANDIDATE.DASHBOARD}
        backLabel="Back to Dashboard"
      />
    );
  }

  return (
    <main className="min-h-screen bg-dot-grid flex items-center justify-center p-6">
      <Card className="max-w-2xl w-full space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono font-bold text-sky uppercase text-xs">Test Taker Check-In</p>
            <h1 className="font-display text-3xl uppercase mt-1">Ready to enter the room</h1>
          </div>
          <Chip variant="ai" className="max-w-[260px]">
            <span className="truncate">Room: {String(sessionId)}</span>
          </Chip>
        </div>

        <div className="grid md:grid-cols-2 gap-4 items-center">
          <div className="aspect-video bg-[#141418] border-2 border-ink rounded-lg overflow-hidden flex items-center justify-center">
            {camOk ? (
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover -scale-x-100" />
            ) : (
              <div className="text-center text-paper/70 text-xs p-4">
                <Video className="w-8 h-8 mx-auto mb-2 text-sky" />
                Camera preview appears here
              </div>
            )}
          </div>

          <div className="space-y-3 text-sm">
            <div className="p-2.5 bg-fog border-2 border-ink rounded flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-bold">
                <Mic className="w-4 h-4" /> Microphone
              </span>
              <Chip variant={micOk ? "success" : "default"}>{micOk ? "READY" : "UNTESTED"}</Chip>
            </div>
            <div className="p-2.5 bg-fog border-2 border-ink rounded flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-bold">
                <Video className="w-4 h-4" /> Camera
              </span>
              <Chip variant={camOk ? "success" : "default"}>{camOk ? "READY" : "OPTIONAL"}</Chip>
            </div>
            <div className="p-2.5 bg-fog border-2 border-ink rounded flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-bold">
                <Wifi className="w-4 h-4" /> Server Ping
              </span>
              <Chip variant={pingStatus === "ok" ? "success" : pingStatus === "offline" ? "danger" : "default"}>
                {pingStatus === "checking"
                  ? "Measuring..."
                  : pingStatus === "ok"
                    ? `${latencyMs} ms`
                    : "Offline"}
              </Chip>
            </div>
            <Button variant="secondary" size="sm" className="w-full" onClick={testDevices}>
              Test Camera &amp; Mic
            </Button>
            <p className="text-xs text-mid">{mediaMessage}</p>
          </div>
        </div>

        <label className="flex items-start gap-2 text-sm cursor-pointer p-3 bg-pop/30 border-2 border-ink rounded">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1"
          />
          <span>
            I consent to live audio/video communication, screen sharing, and real-time code evaluation with the examiner.
          </span>
        </label>

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => router.push(ROUTES.CANDIDATE.DASHBOARD)}>
            Back
          </Button>
          <Button onClick={handleJoin} disabled={!consent || joining}>
            <CheckCircle2 className="w-4 h-4" />
            {joining ? "Entering..." : "Join Interview Room"}
          </Button>
        </div>
      </Card>
    </main>
  );
}
