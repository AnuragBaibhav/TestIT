"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock, Copy, Check, AlertCircle } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Tabs from "@/components/ui/Tabs";
import ProgressBar from "@/components/ui/ProgressBar";
import { api } from "@/lib/api";
import { ENDPOINTS, ROUTES } from "@/constants/routes";
import { useUserStore } from "@/store/userStore";
import { calculateProfileCompleteness, parseRoomCodeInput } from "@/utils/validators";
import { DEMO_SUMMARY, isDemoMode } from "@/lib/demo-data";

const ATTENDANCE_BADGE = {
  present: { label: "Present", variant: "success" },
  absent: { label: "Absent", variant: "danger" },
  awaiting: { label: "Awaiting Join", variant: "warning" },
  scheduled: { label: "Scheduled", variant: "ai" },
};

const BUCKET_BADGE = {
  live: { label: "LIVE NOW", variant: "success" },
  upcoming: { label: "UPCOMING", variant: "ai" },
  past: { label: "PAST", variant: "default" },
};

function formatMeetDate(iso) {
  if (!iso) return "Instant Session";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Instant Session";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function DashboardPage() {
  const router = useRouter();
  const user = useUserStore((state) => state.user);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const [validatingRoom, setValidatingRoom] = useState(false);
  const [startingPractice, setStartingPractice] = useState(false);
  const [meetFilter, setMeetFilter] = useState("all");
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    let active = true;
    if (isDemoMode()) {
      setSummary(DEMO_SUMMARY);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    api
      .get(ENDPOINTS.CANDIDATE.SUMMARY)
      .then((data) => active && setSummary(data))
      .catch((err) => active && setError(err?.message || "Unable to load dashboard."))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, []);

  const nextInterview = summary?.nextInterview;
  const meets = useMemo(() => summary?.meets || [], [summary]);
  const profilePercentage =
    summary?.profileCompleteness ?? calculateProfileCompleteness(user);

  const counts = useMemo(
    () => ({
      all: meets.length,
      live: meets.filter((m) => m.meetBucket === "live").length,
      upcoming: meets.filter((m) => m.meetBucket === "upcoming").length,
      past: meets.filter((m) => m.meetBucket === "past").length,
    }),
    [meets],
  );

  const filteredMeets = useMemo(() => {
    if (meetFilter === "all") return meets;
    return meets.filter((m) => m.meetBucket === meetFilter);
  }, [meets, meetFilter]);

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    setJoinError("");
    const cleaned = parseRoomCodeInput(roomCode) || (isDemoMode() ? "demo-session-fullstack" : "");
    if (!cleaned) {
      setJoinError("Enter a valid meeting link or room code.");
      return;
    }

    if (isDemoMode()) {
      const allowedDemo = meets.some((m) => m.id === cleaned && m.meetBucket !== "past");
      if (!allowedDemo && cleaned !== "demo-session-fullstack") {
        setJoinError("Invalid meeting link or room code. Use demo-session-fullstack or create an account.");
        return;
      }
      router.push(ROUTES.CANDIDATE.CHECKIN(cleaned));
      return;
    }

    setValidatingRoom(true);
    try {
      await api.get(ENDPOINTS.SESSIONS.VALIDATE(cleaned));
      router.push(ROUTES.CANDIDATE.CHECKIN(cleaned));
    } catch (err) {
      setJoinError(
        err?.message || "Invalid meeting link or room code. Check with your examiner and try again.",
      );
    } finally {
      setValidatingRoom(false);
    }
  };

  const handleStartNewSession = async () => {
    if (isDemoMode()) {
      router.push(ROUTES.CANDIDATE.INTERVIEW("demo-session-fullstack"));
      return;
    }
    setStartingPractice(true);
    setError("");
    try {
      const res = await api.post(ENDPOINTS.SESSIONS.PRACTICE, {
        roleTitle: user?.headline || "Technical Coding Interview",
      });
      const target = res?.roomCode || res?.session?._id;
      if (target) router.push(ROUTES.CANDIDATE.CHECKIN(target));
    } catch (err) {
      setError(err?.message || "Could not start a new session.");
    } finally {
      setStartingPractice(false);
    }
  };

  const copyCode = (id) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <>
      <Navbar />
      <main className="bg-dot-grid min-h-[calc(100vh-64px)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-block px-2.5 py-0.5 badge-2d font-mono text-[10px] font-bold uppercase tracking-widest rounded">
                TEST TAKER WORKSPACE
              </span>
              <h1 className="font-display text-3xl sm:text-4xl uppercase">
                {user?.name ? `HEY ${user.name}` : "YOUR WORKSPACE"}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="primary"
                arrow
                onClick={handleStartNewSession}
                disabled={startingPractice}
              >
                {startingPractice
                  ? "Starting..."
                  : isDemoMode()
                    ? "Demo Room"
                    : "Start New Session"}
              </Button>
              {nextInterview?.id && (
                <Link href={ROUTES.CANDIDATE.CHECKIN(nextInterview.id)}>
                  <Button variant="secondary" arrow>
                    Resume Active Meet
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Join by Meet Link or Room Code with strict validation */}
          <Card className="border-l-4 border-l-[#FFD23F] space-y-3">
            <form onSubmit={handleJoinRoom} className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[200px]">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FFD23F]">
                  Join Interview Room
                </p>
                <p className="text-xs text-mid mt-0.5">
                  Paste your room code or invite link to validate and enter.
                </p>
              </div>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => {
                  setRoomCode(e.target.value);
                  if (joinError) setJoinError("");
                }}
                placeholder={isDemoMode() ? "demo-session-fullstack" : "Room code or invite link..."}
                className={`input max-w-sm font-mono text-sm ${joinError ? "border-coral" : ""}`}
              />
              <Button
                type="submit"
                variant="primary"
                arrow
                disabled={validatingRoom || (!roomCode.trim() && !isDemoMode())}
              >
                {validatingRoom ? "Checking..." : "Join Room"}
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
              Loading sessions...
            </Card>
          ) : (
            <div className="grid lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 card-interactive">
                {nextInterview ? (
                  <>
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-sky">
                          NEXT ACTIVE MEET
                        </p>
                        <h2 className="font-display text-xl uppercase mt-0.5">
                          {nextInterview.title}
                        </h2>
                        <p className="text-xs font-mono text-mid mt-1">
                          {nextInterview.durationMinutes} MIN &nbsp;|&nbsp; ROOM{" "}
                          <span className="font-bold text-[#FFD23F]">{nextInterview.id}</span>
                        </p>
                      </div>
                      <Chip variant={nextInterview.meetBucket === "live" ? "success" : "ai"}>
                        {nextInterview.meetBucket === "live" ? "LIVE" : "UPCOMING"}
                      </Chip>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3 mt-6">
                      <div className="bg-fog border-2 border-ink rounded p-3">
                        <p className="font-mono text-[10px] uppercase text-mid">Scheduled</p>
                        <p className="font-bold text-sm mt-1">
                          {formatMeetDate(nextInterview.scheduledAt)}
                        </p>
                      </div>
                      <div className="bg-fog border-2 border-ink rounded p-3">
                        <p className="font-mono text-[10px] uppercase text-mid">Attendance</p>
                        <p className="font-display text-lg uppercase mt-0.5 text-[#FFD23F]">
                          {ATTENDANCE_BADGE[nextInterview.attendance]?.label || "Ready"}
                        </p>
                      </div>
                      <div className="bg-fog border-2 border-ink rounded p-3">
                        <p className="font-mono text-[10px] uppercase text-mid">Format</p>
                        <p className="font-bold text-sm mt-1">
                          {nextInterview.mode || "Coding + Video"}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="py-2 space-y-2">
                    <h2 className="font-display text-xl uppercase">No Upcoming Meet</h2>
                    <p className="text-sm text-mid">
                      Paste a room code above or start a new session whenever ready.
                    </p>
                  </div>
                )}
              </Card>

              <Card className="card-interactive flex flex-col justify-between gap-4 border-l-4 border-l-[#2F80ED]">
                <div>
                  <h2 className="font-display text-xl uppercase mb-4">Profile Strength</h2>
                  <ProgressBar
                    value={profilePercentage}
                    label="Completion"
                    counter={`${profilePercentage}%`}
                  />
                </div>
                <Link
                  href="/profile"
                  className="font-mono text-xs font-bold uppercase tracking-wider text-[#FFD23F] hover:underline inline-flex items-center gap-1"
                >
                  Edit Profile →
                </Link>
              </Card>
            </div>
          )}

          {/* SCHEDULED MEETS (UPCOMING / LIVE / PAST + PRESENT / ABSENT ATTENDANCE) */}
          <section aria-labelledby="scheduled-meets-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="scheduled-meets-heading" className="font-display text-2xl uppercase">
                  Scheduled Meets &amp; Attendance
                </h2>
                <p className="text-xs font-mono text-mid uppercase mt-0.5">
                  Track upcoming rooms, active calls, and present / absent history
                </p>
              </div>
              <Tabs
                activeTab={meetFilter}
                onChange={setMeetFilter}
                tabs={[
                  { id: "all", label: `All (${counts.all})` },
                  { id: "live", label: `Live (${counts.live})` },
                  { id: "upcoming", label: `Upcoming (${counts.upcoming})` },
                  { id: "past", label: `Past (${counts.past})` },
                ]}
              />
            </div>

            {filteredMeets.length > 0 ? (
              <div className="space-y-3">
                {filteredMeets.map((meet) => {
                  const bucket = BUCKET_BADGE[meet.meetBucket] || BUCKET_BADGE.upcoming;
                  const att = ATTENDANCE_BADGE[meet.attendance] || ATTENDANCE_BADGE.scheduled;
                  return (
                    <Card
                      key={meet.sessionId || meet.id}
                      className="card-interactive flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-[240px]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-base">{meet.title}</h3>
                          <Chip variant={bucket.variant}>{bucket.label}</Chip>
                          <Chip variant={att.variant}>
                            Attendance: {att.label}
                          </Chip>
                          {typeof meet.score === "number" && (
                            <span className="px-2.5 py-0.5 bg-[#FFD23F] text-[#111111] border-2 border-[#111111] rounded font-mono text-[11px] font-bold tabular-nums">
                              {meet.score} / 100
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-mid">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-sky" />
                            {formatMeetDate(meet.scheduledAt)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#FFD23F]" />
                            {meet.durationMinutes} min
                          </span>
                          <button
                            type="button"
                            onClick={() => copyCode(meet.id)}
                            className="inline-flex items-center gap-1 hover:text-[var(--fg)] transition"
                            title="Copy room code"
                          >
                            <span>Room: {meet.id}</span>
                            {copiedId === meet.id ? (
                              <Check className="w-3.5 h-3.5 text-mint" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {meet.meetBucket !== "past" ? (
                          <Link href={ROUTES.CANDIDATE.CHECKIN(meet.id)}>
                            <Button size="sm" variant="primary" arrow>
                              {meet.meetBucket === "live" ? "Join Now" : "Check In"}
                            </Button>
                          </Link>
                        ) : meet.attendance === "present" ? (
                          <Link href={ROUTES.CANDIDATE.RESULTS(meet.id)}>
                            <Button size="sm" variant="secondary" arrow>
                              View Report
                            </Button>
                          </Link>
                        ) : (
                          <span className="font-mono text-[11px] font-bold uppercase text-[#FF5A4F] px-2.5 py-1 border border-[#FF5A4F] rounded">
                            Missed Meet
                          </span>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="font-mono text-xs uppercase text-mid">
                No meets in the {meetFilter} category yet.
              </Card>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
