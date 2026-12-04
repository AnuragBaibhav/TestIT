export default function Toast({ type = "success", message, onClose }) {
  if (!message) return null;
  const colors = { success: "bg-mint", error: "bg-coral", tip: "bg-sky" };
  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 ${colors[type] || "bg-pop"} font-bold text-sm border-2 border-ink rounded shadow-hard`}
    >
      <span>{message}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Close">
          ×
        </button>
      )}
    </div>
  );
}
