import Link from "next/link";
import Chip from "@/components/ui/Chip";
import Button from "@/components/ui/Button";
import { ROUTES } from "@/constants/routes";

const ATTENDANCE_META = {
  present: { label: "Present", variant: "success" },
  absent: { label: "Absent", variant: "danger" },
  awaiting: { label: "Awaiting", variant: "warning" },
  scheduled: { label: "Scheduled", variant: "ai" },
};

export default function CandidateTable({ candidates = [], isExaminer = false }) {
  return (
    <div className="card overflow-x-auto">
      <h2 className="font-display text-xl uppercase mb-4">Recent Interviews &amp; Attendance</h2>
      <table className="w-full text-left text-sm">
        <tbody>
          {candidates.map((candidate) => {
            const sid = candidate.sessionId || candidate.id || candidate._id;
            const att = ATTENDANCE_META[candidate.attendance] || null;
            return (
              <tr key={candidate.id || candidate._id} className="border-t-2 border-line">
                <td className="py-3 font-bold">
                  <div>{candidate.name}</div>
                  {candidate.email && (
                    <div className="text-xs font-normal text-mid">{candidate.email}</div>
                  )}
                </td>
                <td className="py-3 text-mid">{candidate.role}</td>
                <td className="py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Chip variant={candidate.status === "live" ? "success" : "default"}>
                      {candidate.status}
                    </Chip>
                    {att && <Chip variant={att.variant}>{att.label}</Chip>}
                  </div>
                </td>
                <td className="py-3 font-mono">{candidate.score ?? "—"}</td>
                {isExaminer && sid && (
                  <td className="py-3 text-right space-x-2 whitespace-nowrap">
                    <Link href={ROUTES.RECRUITER.LIVE_SESSION(sid)}>
                      <Button size="sm" variant="ai">
                        Open Console
                      </Button>
                    </Link>
                    <Link href={ROUTES.RECRUITER.REPORT(sid)}>
                      <Button size="sm" variant="secondary">
                        Report
                      </Button>
                    </Link>
                  </td>
                )}
              </tr>
            );
          })}
          {!candidates.length && (
            <tr>
              <td className="py-4 text-mid">No interview sessions recorded yet.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
