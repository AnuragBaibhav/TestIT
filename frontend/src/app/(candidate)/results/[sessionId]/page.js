"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ReportSummary from "@/components/dashboard/ReportSummary";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import { api } from "@/lib/api";
import { ENDPOINTS, ROUTES } from "@/constants/routes";
import { isDemoMode } from "@/lib/demo-data";

export default function CandidateResultsPage() {
  const { sessionId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isDemoMode()) {
      setData({
        report: {
          overallScore: 0,
          recommendation: "DEMO",
          skills: [],
          strengths: ["Demo preview completed. Register an account to save real interview scores in MongoDB."],
          improvements: [],
          integritySummary: { tabSwitches: 0, pasteEvents: 0 },
        },
      });
      setLoading(false);
      return;
    }

    api
      .get(ENDPOINTS.SESSIONS.REPORT(sessionId))
      .then((res) => setData(res))
      .catch((err) => setError(err?.message || "Unable to load interview report."))
      .finally(() => setLoading(false));
  }, [sessionId]);

  const report = data?.report;
  const session = data?.session;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase text-sky">Session Report</p>
          <h1 className="font-display text-3xl uppercase mt-1">
            {session?.roleTitle || "Interview Results"}
          </h1>
        </div>
        {report?.recommendation && (
          <Chip
            variant={
              report.recommendation === "HIRE"
                ? "success"
                : report.recommendation === "NO_HIRE"
                  ? "danger"
                  : "warning"
            }
          >
            {report.recommendation}
          </Chip>
        )}
      </div>

      {error && <Card className="text-coral font-bold">{error}</Card>}

      {loading ? (
        <Card>Loading your real interview results...</Card>
      ) : report ? (
        <>
          <ReportSummary
            overallScore={report.overallScore ?? 0}
            skills={report.skills || []}
          />

          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <h2 className="font-display text-lg uppercase mb-3">Strengths</h2>
              <ul className="list-disc pl-5 text-sm space-y-1.5">
                {(report.strengths || []).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </Card>
            <Card>
              <h2 className="font-display text-lg uppercase mb-3">Areas to Improve</h2>
              <ul className="list-disc pl-5 text-sm space-y-1.5 text-mid">
                {(report.improvements || []).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </Card>
          </div>

          {session?.codeSubmissions?.length > 0 && (
            <Card>
              <h2 className="font-display text-lg uppercase mb-3">Code Submissions</h2>
              <div className="space-y-2">
                {session.codeSubmissions.map((sub, i) => (
                  <div
                    key={i}
                    className="p-3 bg-fog border-2 border-ink rounded flex items-center justify-between text-sm"
                  >
                    <span className="font-bold">
                      {sub.problemId || "Coding Challenge"} · {sub.language}
                    </span>
                    <Chip variant={sub.passedCount === sub.totalCount ? "success" : "warning"}>
                      {sub.passedCount}/{sub.totalCount} Tests Passed
                    </Chip>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      ) : null}

      <Link href={ROUTES.CANDIDATE.DASHBOARD}>
        <Button>Back to dashboard</Button>
      </Link>
    </div>
  );
}
