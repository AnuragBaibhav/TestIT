"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import ScoreChart from "@/components/dashboard/ScoreChart";
import CandidateTable from "@/components/dashboard/CandidateTable";
import { api } from "@/lib/api";
import { ENDPOINTS, ROUTES } from "@/constants/routes";
import { useUserStore } from "@/store/userStore";
import { DEMO_RECRUITER_DATA, isDemoMode } from "@/lib/demo-data";
import { parseRoomCodeInput } from "@/utils/validators";

export default function RecruiterDashboardPage() {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [roomInput, setRoomInput] = useState("");
  const [joinError, setJoinError] = useState("");
  const [validatingRoom, setValidatingRoom] = useState(false);
  const [launching, setLaunching] = useState(false);

  useEffect(() => {
    if (isDemoMode()) {
      setData(DEMO_RECRUITER_DATA);
      setLoading(false);
      return;
    }
    api
      .get(ENDPOINTS.RECRUITER.DASHBOARD)
      .then((res) => setData(res))
      .catch((err) => setError(err?.message || "Unable to load examiner dashboard from database."))
      .finally(() => setLoading(false));
  }, []);

  const handleQuickLaunch = async () => {
    if (isDemoMode()) {
      router.push(ROUTES.RECRUITER.LIVE_SESSION("demo-session-fullstack"));
      return;
    }
    setLaunching(true);
    setError("");
    try {
      const res = await api.post(
        ENDPOINTS.RECRUITER.QUICK_SESSION,
        { roleTitle: "Live Coding & Technical Interview" },
        { timeout: 6000 },
      );
      router.push(ROUTES.RECRUITER.LIVE_SESSION(res?.roomCode || res?.session?._id));
    } catch (err) {
      setError(err?.message || "Failed to launch live room in database.");
    } finally {
      setLaunching(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    setJoinError("");
    const target = parseRoomCodeInput(roomInput) || (isDemoMode() ? "demo-session-fullstack" : "");
    if (!target) {
      setJoinError("Enter a valid room code or interview link.");
      return;
    }

    if (isDemoMode()) {
      if (target !== "demo-session-fullstack") {
        setJoinError("Invalid meeting link or room code. Demo console uses demo-session-fullstack.");
        return;
      }
      router.push(ROUTES.RECRUITER.LIVE_SESSION(target));
      return;
    }

    setValidatingRoom(true);
    try {
      await api.get(ENDPOINTS.SESSIONS.VALIDATE(target));
      router.push(ROUTES.RECRUITER.LIVE_SESSION(target));
    } catch (err) {
      setJoinError(
        err?.message || "Invalid meeting link or room code. Verify the room exists or create a new room.",
      );
    } finally {
      setValidatingRoom(false);
    }
  };

  const metrics = data?.metrics || {};

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-sky">
            EXAMINER PORTAL{user?.name ? ` · ${user.name}` : ""}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl uppercase mt-1">
            Examiner Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {isDemoMode() && (
            <Link href={ROUTES.RECRUITER.LIVE_SESSION("demo-session-fullstack")}>
              <Button variant="secondary" arrow>
                Demo Console
              </Button>
            </Link>
          )}
          <Button variant="primary" arrow onClick={handleQuickLaunch} disabled={launching}>
            {launching ? "Creating..." : "Launch Live Room"}
          </Button>
          <Link href={ROUTES.RECRUITER.CREATE_INTERVIEW}>
            <Button variant="secondary">Create Interview</Button>
          </Link>
        </div>
      </div>

      <Card className="border-l-4 border-l-[#2F80ED] space-y-3">
        <form onSubmit={handleJoinRoom} className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[200px]">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-sky">
              Enter Live Console
            </p>
            <p className="text-xs text-mid mt-0.5">
              Connect to an active room code or invite link to monitor code, video, and grading.
            </p>
          </div>
          <input
            type="text"
            value={roomInput}
            onChange={(e) => {
              setRoomInput(e.target.value);
              if (joinError) setJoinError("");
            }}
            placeholder={isDemoMode() ? "demo-session-fullstack" : "Room code or link..."}
            className={`input max-w-sm font-mono text-sm ${joinError ? "border-coral" : ""}`}
          />
          <Button
            type="submit"
            variant="primary"
            arrow
            disabled={validatingRoom || (!roomInput.trim() && !isDemoMode())}
          >
            {validatingRoom ? "Checking..." : "Open Console"}
          </Button>
        </form>
        {joinError && (
          <div className="p-2.5 rounded border-2 border-[#FF5A4F] bg-[#FF5A4F]/15 text-[#FF5A4F] font-mono text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{joinError}</span>
          </div>
        )}
      </Card>

      {error && <p className="text-coral font-bold text-sm">{error}</p>}

      {loading ? (
        <Card className="font-mono text-xs uppercase text-mid">
          Loading dashboard metrics...
        </Card>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              ["activeInterviews", "Active Sessions", "border-l-[#2F80ED]", "text-sky"],
              ["candidatesScreened", "Total Sessions", "border-l-[#FFD23F]", "text-[#FFD23F]"],
              ["averageScore", "Average Score", "border-l-[#2F80ED]", "text-sky"],
              ["flaggedCount", "Integrity Flags", "border-l-[#FFD23F]", "text-[#FFD23F]"],
            ].map(([key, label, borderCls, numCls]) => (
              <Card
                key={key}
                className={`card-interactive border-l-4 ${borderCls}`}
              >
                <span className={`font-display text-4xl tabular-nums ${numCls}`}>
                  {metrics[key] !== undefined ? metrics[key] : "0"}
                </span>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-mid mt-1">
                  {label}
                </p>
              </Card>
            ))}
          </div>
          <ScoreChart data={data?.scoreDistribution || []} />
          <CandidateTable candidates={data?.recentInterviews || []} isExaminer />
        </>
      )}
    </div>
  );
}
