export default function Input({
  label,
  error,
  success,
  className = "",
  ...props
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <input
        className={`input ${className} ${error ? "border-coral" : success ? "border-mint" : ""}`}
        {...props}
      />
      {error && <span className="text-xs font-bold text-coral">{error}</span>}
    </label>
  );
}
