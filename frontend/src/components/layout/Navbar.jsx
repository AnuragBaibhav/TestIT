"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import Button from "@/components/ui/Button";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function Navbar() {
  const { user, role, logout } = useAuth();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isRecruiter = Boolean(user && (role === "recruiter" || role === "admin"));
  const isCandidate = Boolean(user && !isRecruiter);

  const dashboardHref = isRecruiter
    ? ROUTES.RECRUITER.DASHBOARD
    : ROUTES.CANDIDATE.DASHBOARD;

  const navItems = isCandidate
    ? [
        { label: "HOME", href: "/" },
        { label: "DASHBOARD", href: "/dashboard" },
        { label: "PROFILE", href: "/profile" },
      ]
    : isRecruiter
      ? [
          { label: "HOME", href: "/" },
          { label: "CONSOLE", href: "/recruiter/dashboard" },
          { label: "INTERVIEWS", href: "/recruiter/interviews" },
          { label: "CANDIDATES", href: "/recruiter/candidates" },
        ]
      : [
          { label: "HOME", href: "/" },
          { label: "WORKFLOW", href: "/#workflow" },
          { label: "EVALUATION", href: "/#evaluation" },
          { label: "WORKSPACES", href: "/#tracks" },
          { label: "FAQS", href: "/#faqs" },
        ];

  return (
    <header className="sticky top-0 z-40 h-nav nav-surface border-b-2">
      <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        <Link href={ROUTES.HOME} className="flex items-center gap-2.5 shrink-0 group">
          <span className="w-8 h-8 bg-[#FFD23F] text-[#111111] font-display text-xs border-2 border-[#111111] rounded shadow-[2px_2px_0_0_#2F80ED] flex items-center justify-center group-hover:-translate-y-0.5 transition">
            T
          </span>
          <span className="font-display text-lg uppercase tracking-tight text-[var(--fg)]">
            TestIT
          </span>
        </Link>

        {/* Center Navigation — Strictly Role-Scoped */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest"
        >
          {navItems.map((item) => {
            const isActive = item.href === pathname;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`px-3 py-1.5 rounded border-2 transition-all duration-150 ${
                  isActive
                    ? "border-[#FFD23F] bg-[#FFD23F] text-[#111111] shadow-[2px_2px_0_0_#2F80ED]"
                    : "border-transparent text-mid hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)] hover:border-[#FFD23F]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeToggle />

          {user ? (
            <>
              <Link href={dashboardHref} className="hidden sm:inline-block">
                <Button size="sm" variant="secondary">
                  {isRecruiter ? "Console" : "Dashboard"}
                </Button>
              </Link>
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  await logout();
                  window.location.href = ROUTES.LOGIN;
                }}
              >
                Log out
              </Button>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2.5">
              <Link href={ROUTES.LOGIN}>
                <Button size="sm" variant="secondary">
                  Log in
                </Button>
              </Link>
              <Link href={ROUTES.REGISTER}>
                <Button size="sm" variant="primary" arrow>
                  Register
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
            className="lg:hidden w-9 h-9 border-2 border-[var(--border-strong)] rounded bg-[var(--surface)] text-[var(--fg)] flex items-center justify-center shadow-[2px_2px_0_0_#FFD23F]"
          >
            {drawerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {drawerOpen && (
        <div className="lg:hidden nav-surface border-b-2 px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-2 font-mono text-xs font-bold uppercase">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className="p-2.5 border-2 border-[var(--border-strong)] rounded bg-[var(--surface)] text-[var(--fg)] hover:border-[#FFD23F]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="flex gap-2 pt-2 border-t border-line">
            {user ? (
              <Link href={dashboardHref} onClick={() => setDrawerOpen(false)} className="flex-1">
                <Button className="w-full" variant="primary">
                  {isRecruiter ? "Open Console" : "Open Dashboard"}
                </Button>
              </Link>
            ) : (
              <>
                <Link href={ROUTES.LOGIN} onClick={() => setDrawerOpen(false)} className="flex-1">
                  <Button className="w-full" variant="secondary">
                    Log in
                  </Button>
                </Link>
                <Link href={ROUTES.REGISTER} onClick={() => setDrawerOpen(false)} className="flex-1">
                  <Button className="w-full" variant="primary" arrow>
                    Register
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
