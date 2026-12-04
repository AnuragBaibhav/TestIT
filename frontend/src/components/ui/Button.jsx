import React from "react";

const VARIANT_CLASSES = {
  primary:
    "bg-[#2F80ED] text-white border-[#3B82F6] shadow-[3px_3px_0_0_#1D4ED8] hover:bg-[#3B82F6]",
  secondary:
    "bg-[var(--surface)] text-[var(--fg)] border-[var(--border-strong)] shadow-[3px_3px_0_0_var(--shadow-color)]",
  ai: "bg-[#2F80ED] text-white border-[#3B82F6] shadow-[3px_3px_0_0_var(--shadow-accent)] hover:bg-[#3B82F6]",
  danger:
    "bg-[#FF5A4F] text-[#111111] border-[#111111] shadow-[3px_3px_0_0_#111111] hover:bg-[#ff6d63]",
  ghost:
    "bg-transparent text-[var(--fg)] border-transparent shadow-none hover:border-[var(--border-strong)]",
};

const SIZES = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-xs",
  lg: "h-12 px-6 text-sm",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  icon: Icon,
  arrow = false,
  className = "",
  ...props
}) {
  return (
    <button
      className={`btn font-mono font-bold uppercase tracking-wider border-2 rounded inline-flex items-center justify-center gap-2 select-none transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      <span>{children}</span>
      {arrow && <span className="btn-arrow font-mono" aria-hidden="true">→</span>}
    </button>
  );
}
