export default function Chip({ children, variant = "default", className = "", onRemove }) {
  const colors = {
    default: "bg-paper text-ink",
    ai: "bg-sky text-white border-[#3B82F6]",
    success: "bg-mint text-[#111111]",
    warning: "bg-pop text-[#111111]",
    danger: "bg-coral text-[#111111]",
  };
  return (
    <span
      className={`px-2.5 min-h-[24px] py-0.5 text-[11px] font-mono font-bold border-2 border-ink rounded inline-flex items-center gap-1 uppercase tracking-wider whitespace-nowrap shrink-0 ${colors[variant] || colors.default} ${className}`}
    >
      {children}
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label="Remove" className="ml-0.5 hover:opacity-75">
          ×
        </button>
      )}
    </span>
  );
}
