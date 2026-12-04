export default function ProgressBar({ value = 0, label, counter, striped = true }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="space-y-2">
      {(label || counter) && (
        <div className="flex justify-between items-baseline text-xs font-mono font-bold uppercase tracking-wider">
          <span>{label}</span>
          <span className="tabular-nums text-sky">{counter || `${clamped}%`}</span>
        </div>
      )}
      <div className="w-full h-3.5 bg-fog border-2 border-ink rounded overflow-hidden p-0.5">
        <div
          className={`h-full bg-[#2F80ED] rounded-sm transition-all duration-1000 ease-out ${
            striped ? "progress-striped" : ""
          }`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
