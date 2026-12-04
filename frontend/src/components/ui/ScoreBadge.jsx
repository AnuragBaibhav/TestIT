import { getScoreBand } from "@/utils/formatters";

export default function ScoreBadge({ score, burst = false, size = "md" }) {
  const band = getScoreBand(score);
  if (burst) {
    return (
      <div className="relative inline-flex items-center justify-center w-28 h-28">
        <div
          className={`absolute inset-2 rotate-6 border-2 border-ink ${band.bg}`}
        />
        <div className="relative text-center">
          <span className="font-display text-3xl">{score}</span>
          <span className="block text-[10px] font-bold uppercase">
            {band.label}
          </span>
        </div>
      </div>
    );
  }
  return (
    <span
      className={`chip ${band.bg} ${size === "lg" ? "px-3 py-1 text-base" : ""}`}
    >
      {score} <span className="text-[10px]">({band.label})</span>
    </span>
  );
}
