"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Copy, Check, Trash2 } from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Tabs from "@/components/ui/Tabs";
import { api } from "@/lib/api";
import { ENDPOINTS, ROUTES } from "@/constants/routes";
import { DEMO_RECRUITER_DATA, isDemoMode } from "@/lib/demo-data";

const ATTENDANCE_META = {
  present: { label: "Present", variant: "success" },
  absent: { label: "Absent", variant: "danger" },
  awaiting: { label: "Awaiting Join", variant: "warning" },
  scheduled: { label: "Scheduled", variant: "ai" },
};

export default function RecruiterInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [filter, setFilter] = useState("all");

  const loadInterviews = () => {
    if (isDemoMode()) {
      setInterviews(
        DEMO_RECRUITER_DATA.recentInterviews.map((r) => ({
          ...r,
          roleTitle: r.role,
          candidateName: r.name,
        })),
      );
      setLoading(false);
      return;
    }

    setLoading(true);
    api
      .get(ENDPOINTS.RECRUITER.INTERVIEWS)
      .then((data) => {
        setInterviews(data?.interviews || []);
      })
      .catch((err) => {
        setError(err?.message || "Unable to load interviews.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInterviews();
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return interviews;
    return interviews.filter((i) => i.meetBucket === filter);
  }, [interviews, filter]);

  const copyCandidateLink = (sid) => {
    if (typeof window === "undefined") return;
    navigator.clipboard?.writeText(`${window.location.origin}/interview/${sid}/check-in`);
    setCopiedId(sid);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleDelete = async (sid) => {
    if (isDemoMode()) return;
    try {
      await api.delete(ENDPOINTS.RECRUITER.SESSION_DELETE(sid));
      setInterviews((prev) => prev.filter((item) => (item.sessionId || item._id) !== sid && item.id !== sid));
    } catch (err) {
      setError(err?.message || "Failed to delete session.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FFD23F]">
            SCHEDULE &amp; ATTENDANCE
          </p>
          <h1 className="font-display text-3xl uppercase mt-1">
            Interviews &amp; Live Rooms
          </h1>
        </div>
        <Link href={ROUTES.RECRUITER.CREATE_INTERVIEW}>
          <Button arrow>+ Schedule / New Room</Button>
        </Link>
      </div>

      <Tabs
        activeTab={filter}
        onChange={setFilter}
        tabs={[
          { id: "all", label: `All (${interviews.length})` },
          { id: "live", label: `Live (${interviews.filter((i) => i.meetBucket === "live").length})` },
          { id: "upcoming", label: `Upcoming (${interviews.filter((i) => i.meetBucket === "upcoming").length})` },
          { id: "past", label: `Past (${interviews.filter((i) => i.meetBucket === "past").length})` },
        ]}
      />

      {error && <p className="text-coral font-bold text-sm">{error}</p>}

      {loading ? (
        <Card className="font-mono text-xs uppercase text-mid">
          Loading sessions...
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="font-mono text-xs uppercase text-mid">
          No interview meets in this view yet.
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((interview) => {
            const sid = interview.sessionId || interview._id || interview.id;
            const att = ATTENDANCE_META[interview.attendance] || null;
            return (
              <Card key={interview._id || interview.id} className="card-interactive flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="font-bold">{interview.roleTitle || interview.title || "Interview"}</h3>
                    <Chip
                      variant={
                        interview.status === "live"
                          ? "success"
                          : interview.status === "scheduled"
                            ? "warning"
                            : "default"
                      }
                    >
                      {interview.status || "scheduled"}
                    </Chip>
                    {att && <Chip variant={att.variant}>{att.label}</Chip>}
                    {typeof interview.score === "number" && (
                      <Chip variant="ai">Score: {interview.score}</Chip>
                    )}
                    {interview.decision && interview.decision !== "Pending" && (
                      <Chip variant={interview.decision === "HIRE" ? "success" : "default"}>
                        {interview.decision}
                      </Chip>
                    )}
                  </div>
                  <p className="text-sm text-mid">
                    {interview.candidateName || "Awaiting Test Taker"}
                    {interview.candidateEmail ? ` (${interview.candidateEmail})` : ""} · Room{" "}
                    <span className="font-mono font-bold text-[#FFD23F]">{sid}</span>
                    {interview.scheduledAt
                      ? ` · ${new Date(interview.scheduledAt).toLocaleString()}`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => copyCandidateLink(sid)}
                  >
                    {copiedId === sid ? <Check className="w-3.5 h-3.5 text-mint" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === sid ? "Copied" : "Copy Invite"}
                  </Button>
                  <Link href={ROUTES.RECRUITER.LIVE_SESSION(sid)}>
                    <Button variant="ai" size="sm" arrow>Open Console</Button>
                  </Link>
                  <Link href={ROUTES.RECRUITER.REPORT(sid)}>
                    <Button variant="secondary" size="sm">Report</Button>
                  </Link>
                  {!isDemoMode() && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(sid)}
                      title="Delete session"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
