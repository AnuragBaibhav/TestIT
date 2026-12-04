import Chip from "@/components/ui/Chip";

export default function QuestionCard({
  agent = "TECHNICAL",
  question,
  stepIndex = 3,
  totalSteps = 8,
}) {
  return (
    <div className="relative bg-paper border-2 border-ink rounded-lg shadow-hard p-5 max-w-xl w-full">
      <div className="flex items-center justify-between mb-2">
        <Chip variant="ai">{agent} AGENT</Chip>
        <span className="font-mono text-xs font-bold text-mid">
          {String(stepIndex).padStart(2, "0")} of{" "}
          {String(totalSteps).padStart(2, "0")}
        </span>
      </div>
      <p className="text-lg font-bold text-ink leading-snug">{question}</p>
      <p className="text-xs font-semibold text-mid mt-2">
        Take your time. Captions are always shown alongside AI speech.
      </p>
    </div>
  );
}
