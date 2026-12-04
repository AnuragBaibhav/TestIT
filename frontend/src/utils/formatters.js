export function formatDurationTimer(seconds = 0) {
  const value = Math.max(0, Number(seconds) || 0);
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}

export function formatFileSize(bytes = 0) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
}

export function getScoreBand(score = 0) {
  const value = Number(score) || 0;
  if (value >= 80) return { label: "Strong", color: "mint", bg: "bg-mint" };
  if (value >= 60) return { label: "Good", color: "pop", bg: "bg-pop" };
  return { label: "Needs work", color: "coral", bg: "bg-coral" };
}
