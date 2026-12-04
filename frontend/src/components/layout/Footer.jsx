"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/constants/routes";

export default function Footer({ showCta = true }) {
  const { user, role } = useAuth();
  const isRecruiter = Boolean(user && (role === "recruiter" || role === "admin"));
  const isCandidate = Boolean(user && !isRecruiter);

  return (
    <footer className="border-t-2 border-ink">
      {showCta && (
        <div className="bg-[#2F80ED] text-white border-b-2 border-[#111111]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-block px-2.5 py-0.5 bg-[#FFD23F] text-[#111111] border-2 border-[#111111] font-mono text-[11px] font-bold uppercase tracking-widest rounded shadow-[2px_2px_0_0_#111111]">
                READY WHEN YOU ARE
              </span>
              <h2 className="font-display text-3xl sm:text-5xl uppercase leading-none tracking-tight text-white">
                {isCandidate
                  ? "STEP INTO YOUR NEXT CODING SESSION."
                  : "YOUR NEXT TECHNICAL INTERVIEW STARTS HERE."}
              </h2>
              <p className="font-mono text-xs sm:text-sm uppercase tracking-[0.18em] text-white/85">
                LIVE CODING WORKSPACE &nbsp;|&nbsp; HD VIDEO &amp; SCREEN SHARE &nbsp;|&nbsp; CLEAR FEEDBACK
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              {isCandidate ? (
                <Link
                  href={ROUTES.CANDIDATE.DASHBOARD}
                  className="btn h-12 px-6 bg-[#FFD23F] text-[#111111] border-2 border-[#111111] shadow-[4px_4px_0_0_#111111] rounded font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#ffe066]"
                >
                  <span>Go to Dashboard</span>
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </Link>
              ) : isRecruiter ? (
                <Link
                  href={ROUTES.RECRUITER.DASHBOARD}
                  className="btn h-12 px-6 bg-[#FFD23F] text-[#111111] border-2 border-[#111111] shadow-[4px_4px_0_0_#111111] rounded font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#ffe066]"
                >
                  <span>Open Examiner Console</span>
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </Link>
              ) : (
                <>
                  <Link
                    href="/interview/demo-session-fullstack"
                    className="btn h-12 px-6 bg-[#FFD23F] text-[#111111] border-2 border-[#111111] shadow-[4px_4px_0_0_#111111] rounded font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#ffe066]"
                  >
                    <span>Try Coding Room</span>
                    <span className="btn-arrow" aria-hidden="true">→</span>
                  </Link>
                  <Link
                    href="/register"
                    className="btn h-12 px-6 bg-white text-[#111111] border-2 border-[#111111] shadow-[4px_4px_0_0_#111111] rounded font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#F7F8FA]"
                  >
                    <span>Create Account</span>
                    <span className="btn-arrow" aria-hidden="true">→</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="bg-paper">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 bg-[#FFD23F] text-[#111111] font-display text-xs border-2 border-[#111111] rounded shadow-[2px_2px_0_0_#2F80ED] flex items-center justify-center">
                T
              </span>
              <span className="font-display text-lg uppercase text-[var(--fg)]">TestIT&apos;26</span>
            </div>
            <p className="text-xs text-mid leading-relaxed">
              Live technical interview platform combining an interactive coding workspace,
              HD video calling, screen sharing, and clear session evaluations.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-mono font-bold uppercase tracking-widest text-[#FFD23F]">
              Navigation
            </p>
            <ul className="space-y-1.5 text-mid font-semibold">
              <li>
                <a href="/#workflow" className="hover:text-[var(--fg)] transition">
                  Session Workflow
                </a>
              </li>
              <li>
                <a href="/#evaluation" className="hover:text-[var(--fg)] transition">
                  Evaluation Rubric
                </a>
              </li>
              <li>
                <a href="/#tracks" className="hover:text-[var(--fg)] transition">
                  Workspaces
                </a>
              </li>
              <li>
                <a href="/#faqs" className="hover:text-[var(--fg)] transition">
                  FAQs
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-mono font-bold uppercase tracking-widest text-[#FFD23F]">
              Portals
            </p>
            <ul className="space-y-1.5 text-mid font-semibold">
              {!isRecruiter && (
                <li>
                  <Link href="/dashboard" className="hover:text-[var(--fg)] transition">
                    Test Taker Portal
                  </Link>
                </li>
              )}
              {!isCandidate && (
                <li>
                  <Link href="/recruiter/dashboard" className="hover:text-[var(--fg)] transition">
                    Examiner Portal
                  </Link>
                </li>
              )}
              <li>
                <Link href="/login" className="hover:text-[var(--fg)] transition">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[var(--fg)] transition">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-mono font-bold uppercase tracking-widest text-[#FFD23F]">
              Languages
            </p>
            <p className="text-mid font-semibold leading-relaxed">
              JavaScript, Python, Java, and C++ with automated test execution and live output.
            </p>
          </div>
        </div>

        <div className="border-t-2 border-ink px-4 sm:px-6 py-4">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono text-mid">
            <span>TESTIT PLATFORM // 2026</span>
            <span>BUILT FOR REAL-TIME CODING &amp; VIDEO INTERVIEWS</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
