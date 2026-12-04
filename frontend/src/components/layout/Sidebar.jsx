"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export default function Sidebar({ variant = "candidate" }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const links =
    variant === "recruiter"
      ? [
          ["Examiner Dashboard", "/recruiter/dashboard"],
          ["Interviews & Rooms", "/recruiter/interviews"],
          ["Create Interview", "/recruiter/interviews/create"],
          ["Demo Room Session", "/recruiter/sessions/demo-session-fullstack"],
          ["Candidates", "/recruiter/candidates"],
        ]
      : [
          ["Dashboard", "/dashboard"],
          ["Profile", "/profile"],
          ["Demo Room Session", "/interview/demo-session-fullstack"],
        ];

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <aside className="hidden md:flex flex-col justify-between w-64 shrink-0 bg-paper border-r-2 border-ink p-5">
      <div>
        <Link href="/" className="flex items-center gap-2.5 mb-6 group">
          <span className="w-7 h-7 bg-[#FFD23F] text-[#111111] font-display border-2 border-[#111111] rounded shadow-[2px_2px_0_0_#2F80ED] flex items-center justify-center text-xs group-hover:-translate-y-0.5 transition">
            T
          </span>
          <span className="font-display uppercase text-lg text-ink">TestIT</span>
        </Link>
        <div
          className={`px-2.5 py-1 mb-6 rounded border-2 border-ink font-mono text-[11px] font-bold uppercase inline-block ${
            variant === "recruiter" ? "bg-pop text-[#111111]" : "bg-[#2F80ED] text-white"
          }`}
        >
          {variant === "recruiter" ? "Examiner Portal" : "Test Taker Portal"}
        </div>
        <nav aria-label="Portal Navigation" className="space-y-2">
          {links.map(([label, href]) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`block p-2.5 font-mono font-bold text-xs uppercase tracking-wider rounded border-2 transition ${
                  active
                    ? "bg-[#FFD23F] text-[#111111] border-[#111111] shadow-[2px_2px_0_0_#2F80ED]"
                    : "border-transparent text-mid hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)] hover:border-[#FFD23F]"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="w-full p-2.5 text-left font-mono text-xs font-bold uppercase text-coral border-2 border-ink rounded bg-fog hover:bg-[#FF5A4F] hover:text-[#111111] transition"
      >
        Log out / Switch Role
      </button>
    </aside>
  );
}
