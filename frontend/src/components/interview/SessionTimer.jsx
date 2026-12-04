import { formatDurationTimer } from "@/utils/formatters";

export default function SessionTimer({ seconds = 0 }) {
  return (
    <div className="px-3 py-1 bg-paper border-2 border-ink rounded font-mono font-bold text-sm">
      {formatDurationTimer(seconds)}
    </div>
  );
}
