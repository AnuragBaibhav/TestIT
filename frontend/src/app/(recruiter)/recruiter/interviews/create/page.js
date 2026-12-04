"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { api } from "@/lib/api";
import { ENDPOINTS, ROUTES } from "@/constants/routes";
import { isDemoMode } from "@/lib/demo-data";

export default function CreateInterviewPage() {
  const router = useRouter();
  const [roleTitle, setRoleTitle] = useState("Full-Stack Developer");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [launchMode, setLaunchMode] = useState("live"); // live | scheduled
  const [scheduledAt, setScheduledAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (launchMode === "scheduled" && !scheduledAt) {
      return setError("Select a date and time for a scheduled meet.");
    }

    setSubmitting(true);
    const customCode = roomCode.trim() || `room-${Date.now().toString(36)}`;
    if (isDemoMode()) {
      router.push(ROUTES.RECRUITER.LIVE_SESSION("demo-session-fullstack"));
      return;
    }

    try {
      const payload = {
        roleTitle,
        candidateEmail,
        durationMinutes: Number(durationMinutes),
        roomCode: customCode,
        status: launchMode === "scheduled" ? "scheduled" : "live",
        scheduledAt: launchMode === "scheduled" ? new Date(scheduledAt).toISOString() : undefined,
      };
      const res = await api.post(ENDPOINTS.RECRUITER.QUICK_SESSION, payload);
      if (launchMode === "scheduled") {
        router.push(ROUTES.RECRUITER.INTERVIEWS);
      } else {
        router.push(ROUTES.RECRUITER.LIVE_SESSION(res?.roomCode || customCode));
      }
    } catch (err) {
      setError(err?.message || "Could not create meeting room.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border-l-4 border-l-[#FFD23F]">
      <span className="inline-block px-2 py-0.5 badge-2d font-mono text-[10px] font-bold uppercase tracking-widest rounded">
        EXAMINER SETUP
      </span>
      <h1 className="font-display text-3xl uppercase mt-2">
        Create or Schedule Interview Meet
      </h1>
      <p className="text-sm text-mid mt-1">
        Launch an instant coding + video room or schedule a meet for later.
      </p>

      <form onSubmit={handleSubmit} className="max-w-xl space-y-4 mt-6">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setLaunchMode("live")}
            className={`p-2.5 font-mono text-xs font-bold uppercase border-2 rounded transition ${
              launchMode === "live"
                ? "bg-[#2F80ED] text-white border-[#3B82F6] shadow-[2px_2px_0_0_#FFD23F]"
                : "bg-fog text-ink border-ink hover:border-[#FFD23F]"
            }`}
          >
            Start Live Now
          </button>
          <button
            type="button"
            onClick={() => setLaunchMode("scheduled")}
            className={`p-2.5 font-mono text-xs font-bold uppercase border-2 rounded transition ${
              launchMode === "scheduled"
                ? "bg-[#FFD23F] text-[#111111] border-[#111111] shadow-[2px_2px_0_0_#2F80ED]"
                : "bg-fog text-ink border-ink hover:border-[#FFD23F]"
            }`}
          >
            Schedule Meet
          </button>
        </div>

        <Input
          label="Role Title"
          value={roleTitle}
          onChange={(e) => setRoleTitle(e.target.value)}
          placeholder="Full-Stack Developer"
          required
        />
        <Input
          label="Candidate Email (optional — links meet to candidate dashboard)"
          type="email"
          value={candidateEmail}
          onChange={(e) => setCandidateEmail(e.target.value)}
          placeholder="candidate@example.com"
        />
        {launchMode === "scheduled" && (
          <Input
            label="Scheduled Date & Time"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            required
          />
        )}
        <Input
          label="Custom Room Code (optional)"
          value={roomCode}
          onChange={(e) => setRoomCode(e.target.value)}
          placeholder="e.g. frontend-round-1"
        />
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">Duration (minutes)</span>
          <select
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            className="input"
          >
            <option value={15}>15 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={45}>45 minutes</option>
            <option value={60}>60 minutes</option>
          </select>
        </label>
        {error && <p className="text-sm font-bold text-[#FF5A4F]">{error}</p>}
        <Button type="submit" arrow disabled={submitting}>
          {submitting
            ? "Creating Meet..."
            : launchMode === "scheduled"
              ? "Schedule Meet"
              : "Create & Open Examiner Console"}
        </Button>
      </form>
    </Card>
  );
}
