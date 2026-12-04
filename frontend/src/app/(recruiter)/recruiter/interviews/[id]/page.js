"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import Button from "@/components/ui/Button";
import ReportSummary from "@/components/dashboard/ReportSummary";
import { api } from "@/lib/api";
import { ENDPOINTS, ROUTES } from "@/constants/routes";
import { isDemoMode } from "@/lib/demo-data";

export default function RecruiterReportPage({ params }) {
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
          strengths: ["Demo preview mode — register accounts to view stored MongoDB reports."],
          improvements: [],
          integritySummary: { tabSwitches: 0, pasteEvents: 0 },
        },
      });
      setLoading(false);
      return;
    }
    api
      .get(ENDPOINTS.RECRUITER.REPORT(params.id))
      .then((res) => setData(res))
      .catch((err) => setError(err?.message || "Unable to load interview report from database."))
      .finally(() => setLoading(false));
  }, [params.id]);

  const report = data?.report;
  const session = data?.session;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-sky font-bold uppercase">Examiner Report</p>
          <h1 className="font-display text-3xl uppercase mt-1">
            {session?.roleTitle || params.id}
          </h1>
          {session?.candidateId && (
            <p className="text-sm text-mid mt-1">
              Test Taker: <span className="font-bold text-ink">{session.candidateId.name}</span> ({session.candidateId.email})
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Link href={ROUTES.RECRUITER.LIVE_SESSION(params.id)}>
            <Button variant="ai" size="sm">Open Live Console</Button>
          </Link>
          <Link href={ROUTES.RECRUITER.DASHBOARD}>
            <Button variant="secondary" size="sm">Back to Dashboard</Button>
          </Link>
        </div>
      </div>

      {error && <Card className="text-coral font-bold">{error}</Card>}

      {loading ? (
        <Card>Loading report from database...</Card>
      ) : report ? (
        <>
          <ReportSummary
            overallScore={report.overallScore ?? 0}
            skills={report.skills || []}
          />
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg uppercase">Strengths</h2>
                <Chip variant={report.recommendation === "HIRE" ? "success" : "warning"}>
                  {report.recommendation || "Pending"}
                </Chip>
              </div>
              <ul className="list-disc pl-5 text-sm space-y-1.5">
                {(report.strengths || []).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </Card>
            <Card>
              <h2 className="font-display text-lg uppercase mb-3">Integrity &amp; Improvements</h2>
              <div className="flex flex-wrap gap-2 mb-3">
                <Chip>Tab Switches: {report.integritySummary?.tabSwitches ?? 0}</Chip>
                <Chip>Paste Events: {report.integritySummary?.pasteEvents ?? 0}</Chip>
              </div>
              <ul className="list-disc pl-5 text-sm space-y-1.5 text-mid">
                {(report.improvements || []).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </Card>
          </div>

          {session?.examinerNotes?.length > 0 && (
            <Card>
              <h2 className="font-display text-lg uppercase mb-3">Examiner Notes</h2>
              <div className="space-y-2 text-sm">
                {session.examinerNotes.map((n, i) => (
                  <p key={i} className="p-2.5 bg-fog border-2 border-ink rounded">
                    {n.text}
                  </p>
                ))}
              </div>
            </Card>
          )}
        </>
      ) : null}
    </div>
  );
}
