import ScoreBadge from "@/components/ui/ScoreBadge";
import ProgressBar from "@/components/ui/ProgressBar";

export default function ReportSummary({
  overallScore = 0,
  skills = [],
  onJumpToEvidence,
}) {
  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="card flex items-center justify-center">
        <ScoreBadge score={overallScore} burst />
      </div>
      <div className="card lg:col-span-2 space-y-4">
        <h2 className="font-display text-xl uppercase">Skill breakdown</h2>
        {skills.map((skill) => (
          <ProgressBar
            key={skill.name}
            label={skill.name}
            value={skill.score}
            onSeeEvidence={() => onJumpToEvidence?.(skill)}
          />
        ))}
      </div>
    </div>
  );
}
