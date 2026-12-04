"use client";

const BAR_HEIGHTS = [12, 24, 16, 32, 28, 14, 30, 22, 18, 26, 14, 20];

export default function AudioVisualizer({
  active = false,
  color = "sky",
  label,
}) {
  const barColor =
    color === "sky" ? "bg-sky" : color === "pop" ? "bg-pop" : "bg-mint";
  return (
    <div
      className="inline-flex items-center gap-3"
      aria-label={label || "Audio level meter"}
    >
      <div className="flex items-center gap-1 h-9 px-3 py-1 bg-paper border-2 border-ink rounded-full">
        {BAR_HEIGHTS.map((height, index) => (
          <span
            key={index}
            className={`w-1.5 border border-ink rounded-full transition-all duration-150 ${active ? `${barColor} animate-pulse` : "bg-line"}`}
            style={{
              height: active ? `${height}px` : "8px",
              animationDelay: `${index * 70}ms`,
            }}
          />
        ))}
      </div>
      {label && (
        <span className="text-xs font-bold uppercase tracking-wide">
          {label}
        </span>
      )}
    </div>
  );
}
