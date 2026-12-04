import ProgressBar from "@/components/ui/ProgressBar";

export default function ProfileCompleteness({
  percentage = 70,
  hasResume = true,
}) {
  return (
    <div className="bg-paper border-2 border-ink rounded shadow-hard p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-display text-sm uppercase">
          Profile {percentage}% complete
        </span>
        {!hasResume && (
          <span className="px-2 py-0.5 bg-coral text-xs font-bold border-2 border-ink rounded">
            Resume required
          </span>
        )}
      </div>
      <ProgressBar value={percentage} />
      <p className="text-xs font-semibold text-mid">
        Needs name, headline, skills, valid links, and a PDF resume for 100%.
      </p>
    </div>
  );
}
