"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import { api } from "@/lib/api";
import { ENDPOINTS, ROUTES } from "@/constants/routes";
import { DEMO_RECRUITER_DATA, isDemoMode } from "@/lib/demo-data";

export default function CandidatesPage() {
  const router = useRouter();
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creatingFor, setCreatingFor] = useState(null);

  useEffect(() => {
    if (isDemoMode()) {
      setCandidates(DEMO_RECRUITER_DATA.recentInterviews);
      setLoading(false);
      return;
    }
    api
      .get(ENDPOINTS.RECRUITER.CANDIDATES)
      .then((data) => setCandidates(data?.candidates || []))
      .catch((err) => setError(err?.message || "Unable to load candidates from database."))
      .finally(() => setLoading(false));
  }, []);

  const handleStartWithCandidate = async (candidate) => {
    if (isDemoMode()) {
      router.push(ROUTES.RECRUITER.LIVE_SESSION("demo-session-fullstack"));
      return;
    }
    setCreatingFor(candidate.id);
    try {
      const res = await api.post(ENDPOINTS.RECRUITER.QUICK_SESSION, {
        roleTitle: candidate.headline || "Technical Interview",
        candidateEmail: candidate.email,
      });
      router.push(ROUTES.RECRUITER.LIVE_SESSION(res?.roomCode || res?.session?._id));
    } catch (err) {
      setError(err?.message || "Failed to create session.");
    } finally {
      setCreatingFor(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase text-sky">Examiner Directory</p>
        <h1 className="font-display text-3xl uppercase">Registered Test Takers</h1>
      </div>

      {error && <p className="text-coral font-bold">{error}</p>}

      {loading ? (
        <Card>Loading candidates from database...</Card>
      ) : candidates.length === 0 ? (
        <Card>
          <p className="text-mid">No candidates registered in the database yet.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {candidates.map((c) => (
            <Card key={c.id} className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-lg">{c.name}</h3>
                  <Chip variant={c.status === "ready" ? "success" : "default"}>
                    {c.status || "candidate"}
                  </Chip>
                  {typeof c.score === "number" && (
                    <Chip variant="ai">Avg Score: {c.score}</Chip>
                  )}
                </div>
                <p className="text-sm text-mid">
                  {c.email} · {c.role}
                  {typeof c.sessionsCount === "number" ? ` · ${c.sessionsCount} session(s)` : ""}
                </p>
                {c.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {c.skills.map((skill) => (
                      <Chip key={skill}>{skill}</Chip>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                {c.sessionId && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => router.push(ROUTES.RECRUITER.LIVE_SESSION(c.sessionId))}
                  >
                    Latest Room
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ai"
                  disabled={creatingFor === c.id}
                  onClick={() => handleStartWithCandidate(c)}
                >
                  {creatingFor === c.id ? "Creating..." : "Start Live Interview"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
