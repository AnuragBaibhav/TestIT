"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play, Terminal, Video, CheckCircle2, Plus, Minus } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Button from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { useUserStore } from "@/store/userStore";
import { startDemoSession } from "@/lib/demo-data";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "PRE-CALL CHECK-IN",
    meta: "PING · CAM · MIC",
    description:
      "Test microphone, camera framing, and connection responsiveness before joining your interview room.",
  },
  {
    step: "02",
    title: "LIVE CODING CLI",
    meta: "CODE + TERMINAL",
    description:
      "Write code in JavaScript, Python, Java, or C++ and run terminal commands against live test cases.",
  },
  {
    step: "03",
    title: "VIDEO & SCREEN SHARE",
    meta: "HD AUDIO + SCREEN",
    description:
      "Talk face-to-face, share windows, use live captions, raise hand, and chat right beside your code.",
  },
  {
    step: "04",
    title: "STRUCTURED SCORECARD",
    meta: "FEEDBACK & REPORT",
    description:
      "Receive clear rubric feedback combining automated test results, problem walkthroughs, and notes.",
  },
];

const JOURNEY_STEPS = [
  {
    step: "STEP 01",
    num: "01",
    title: "ENTER YOUR WORKSPACE",
    desc: "Sign in to access your scheduled room or join instantly with an interview room code.",
    side: "left",
    accent: "border-l-[#FFD23F]",
  },
  {
    step: "STEP 02",
    num: "02",
    title: "VERIFY AUDIO & CAMERA",
    desc: "Run a quick hardware check so your mic, camera, and connection are ready from the first minute.",
    side: "right",
    accent: "border-l-[#2F80ED]",
  },
  {
    step: "STEP 03",
    num: "03",
    title: "SOLVE & COLLABORATE LIVE",
    desc: "Code inside the built-in editor and CLI terminal while sharing your screen over video.",
    side: "left",
    accent: "border-l-[#FFD23F]",
  },
  {
    step: "STEP 04",
    num: "04",
    title: "REVIEW COMPLETE FEEDBACK",
    desc: "Wrap up cleanly with transparent test case scores and structured interviewer evaluations.",
    side: "right",
    accent: "border-l-[#2F80ED]",
  },
];

const EVALUATION_WEIGHTS = [
  { label: "CODE CORRECTNESS & TEST SUITES", pct: 35 },
  { label: "PROBLEM SOLVING & COMPLEXITY", pct: 25 },
  { label: "COMMUNICATION & WALKTHROUGH", pct: 20 },
  { label: "CODE CLARITY & EDGE CASES", pct: 20 },
];

const PUBLIC_WORKSPACES = [
  {
    num: "01",
    tier: "FOR CANDIDATES",
    title: "TEST TAKER ROOM",
    tagline: "CODE. EXECUTE. PRESENT.",
    summary:
      "Distraction-free coding workspace combining editor, command terminal, automated checks, and video call.",
    tags: ["CODE EDITOR", "CLI TERMINAL", "TEST RUNNER", "SCREEN SHARE"],
    cta: "LAUNCH CODING ROOM",
    role: "candidate",
    href: "/interview/demo-session-fullstack",
    badgeClass: "bg-[#2F80ED] text-white border-[#111111]",
  },
  {
    num: "02",
    tier: "FOR INTERVIEWERS",
    title: "EXAMINER CONSOLE",
    tagline: "OBSERVE. GUIDE. GRADE.",
    summary:
      "Structured evaluation console with live code view, challenge prompts, private notes, and 1–10 scoring.",
    tags: ["LIVE CODE VIEW", "PROMPT PUSH", "PRIVATE NOTES", "SCORECARD"],
    cta: "OPEN CONSOLE",
    role: "recruiter",
    href: "/recruiter/sessions/demo-session-fullstack",
    badgeClass: "bg-[#FFD23F] text-[#111111] border-[#111111]",
  },
  {
    num: "03",
    tier: "GET STARTED",
    title: "PORTAL ACCOUNTS",
    tagline: "SCHEDULE. JOIN. REVIEW.",
    summary:
      "Create your account to manage interviews, upload your profile, and revisit past session reports anytime.",
    tags: ["PROFILES", "SCHEDULING", "ROOM CODES", "REPORTS"],
    cta: "CREATE ACCOUNT",
    role: null,
    href: "/register",
    badgeClass: "bg-[#2FBF71] text-[#111111] border-[#111111]",
  },
];

const FAQS = [
  {
    q: "HOW DO INTERVIEW PARTICIPANTS JOIN THE SAME ROOM?",
    a: "Your interviewer shares a Room Code or invite link. Enter that code from your dashboard or open the link directly to join the same live coding and video session.",
  },
  {
    q: "WHAT LANGUAGES CAN TEST TAKERS USE IN THE CODING CLI?",
    a: "Write and run JavaScript, Python, Java, and C++ directly in the workspace using commands like run, test, submit, stdin <value>, clear, reset, and help.",
  },
  {
    q: "DOES SCREEN SHARING WORK DURING CODING CHALLENGES?",
    a: "Yes. Both participants can turn audio and camera on or off, share a browser tab or full screen, view live captions, raise hand, and chat in real time.",
  },
  {
    q: "HOW ARE FINAL SCORES CALCULATED?",
    a: "Scores combine passed automated test cases with the interviewer's structured rubric ratings across correctness, complexity, clarity, and communication.",
  },
];

function AnimatedCounter({ target, suffix = "", padTo = 0 }) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      setDisplay(target);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const start = performance.now();
          const duration = 850;
          const tick = (now) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setDisplay(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  const formatted = padTo ? String(display).padStart(padTo, "0") : String(display);
  return (
    <span ref={ref} className="tabular-nums">
      {formatted}
      {suffix}
    </span>
  );
}

function useRevealObserver() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll(".reveal-section"));
    if (!els.length || typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.classList.add("is-visible"));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

export default function HomePage() {
  const router = useRouter();
  const { user, role } = useAuth();
  const setDemoUser = useUserStore((s) => s.setDemoUser);
  const [activeStep, setActiveStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [heroProgress, setHeroProgress] = useState(0);
  const [rubricVisible, setRubricVisible] = useState(false);
  const rubricRef = useRef(null);
  const reducedMotionRef = useRef(false);

  const isRecruiter = Boolean(user && (role === "recruiter" || role === "admin"));
  const isCandidate = Boolean(user && !isRecruiter);

  useRevealObserver();

  useEffect(() => {
    reducedMotionRef.current =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setHeroProgress(100), reducedMotionRef.current ? 0 : 180);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isPaused || reducedMotionRef.current) return undefined;
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 3400);
    return () => clearInterval(interval);
  }, [isPaused]);

  useEffect(() => {
    const el = rubricRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setRubricVisible(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRubricVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const launchDemoRoom = (targetRole, path) => {
    setDemoUser(targetRole);
    startDemoSession(targetRole);
    router.push(path);
  };

  // Hide examiner cards from signed-in candidates so test takers never see examiner controls
  const visibleWorkspaces = isCandidate
    ? PUBLIC_WORKSPACES.filter((w) => w.role !== "recruiter")
    : PUBLIC_WORKSPACES;

  return (
    <>
      <Navbar />
      <main className="bg-dot-grid min-h-screen overflow-x-hidden">
        {/* HERO BLOCK */}
        <section aria-labelledby="hero-title" className="border-b-2 border-ink">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <span className="inline-block px-3 py-1 badge-2d font-mono text-[11px] font-bold uppercase tracking-widest rounded">
                LIVE TECHNICAL ASSESSMENT
              </span>

              <div className="inline-flex items-stretch gap-3">
                <h1
                  id="hero-title"
                  className="font-display text-6xl sm:text-7xl xl:text-8xl leading-[0.9] tracking-tighter uppercase text-ink"
                >
                  TESTIT<span className="text-[#FFD23F]">&apos;26</span>
                </h1>
                <span
                  className="w-2.5 sm:w-3 rounded-sm self-stretch my-1 bg-gradient-to-b from-[#FFD23F] via-[#FFD23F] to-[#2F80ED]"
                  aria-hidden="true"
                />
              </div>

              <div className="space-y-1.5">
                <h2 className="font-display text-lg sm:text-2xl uppercase tracking-tight text-ink">
                  CODING &amp; LIVE INTERVIEW PLATFORM
                </h2>
                <p className="font-mono text-xs sm:text-sm uppercase tracking-[0.22em] text-mid">
                  CODE. CONNECT. EVALUATE.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                {[
                  { icon: Terminal, label: "CODING CLI", color: "text-[#FFD23F]" },
                  { icon: Video, label: "HD SCREEN SHARE", color: "text-sky" },
                  { icon: CheckCircle2, label: "CLEAR RUBRICS", color: "text-mint" },
                ].map(({ icon: Icon, label, color }) => (
                  <div
                    key={label}
                    className="px-3 py-2 border-2 border-ink rounded bg-paper flex items-center gap-2 font-mono text-xs font-bold tracking-wider shadow-pop-sm"
                  >
                    <Icon className={`w-4 h-4 ${color}`} />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <p className="text-base sm:text-lg leading-relaxed text-mid">
                Step into a focused interview room built for{" "}
                <span className="text-[#FFD23F] font-bold">Live Coding Challenges</span>,{" "}
                <span className="text-sky font-bold">Video &amp; Screen Sharing</span>, and
                transparent feedback between candidates and interviewers.
              </p>

              <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-wider">
                <span className="px-3 py-1.5 bg-[#FFD23F] text-[#111111] border-2 border-[#111111] rounded font-bold shadow-[2px_2px_0_0_#2F80ED]">
                  4 LANGUAGES · REAL-TIME ROOMS
                </span>
                <span className="text-mid font-bold">
                  JS · PYTHON · JAVA · C++
                </span>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                {isCandidate ? (
                  <>
                    <Link href="/dashboard">
                      <Button size="lg" variant="primary" arrow>
                        Open Dashboard
                      </Button>
                    </Link>
                    <Button
                      size="lg"
                      variant="secondary"
                      arrow
                      onClick={() => launchDemoRoom("candidate", "/interview/demo-session-fullstack")}
                    >
                      Launch Coding Room
                    </Button>
                  </>
                ) : isRecruiter ? (
                  <>
                    <Link href="/recruiter/dashboard">
                      <Button size="lg" variant="primary" arrow>
                        Examiner Dashboard
                      </Button>
                    </Link>
                    <Button
                      size="lg"
                      variant="secondary"
                      arrow
                      onClick={() => launchDemoRoom("recruiter", "/recruiter/sessions/demo-session-fullstack")}
                    >
                      Live Examiner Console
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      size="lg"
                      variant="primary"
                      arrow
                      onClick={() => launchDemoRoom("candidate", "/interview/demo-session-fullstack")}
                    >
                      Try Coding Room
                    </Button>
                    <Link href="/login">
                      <Button size="lg" variant="secondary" arrow>
                        Sign In
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              {/* Striped Animated Progress Bar */}
              <div className="pt-2 space-y-2.5">
                <div className="flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="w-2.5 h-2.5 bg-[#FFD23F] border border-[#111111] rounded-sm inline-block" />
                  <span className="text-2xl font-bold text-ink">04</span>
                  <span className="text-mid font-bold">/ 04</span>
                  <span className="text-xs uppercase tracking-widest text-mid ml-1">
                    CORE WORKSPACES READY ({heroProgress}%)
                  </span>
                </div>
                <div className="w-full h-3.5 bg-paper border-2 border-ink rounded overflow-hidden p-0.5 shadow-[2px_2px_0_0_#FFD23F]">
                  <div
                    className="h-full progress-striped rounded-sm transition-all duration-1000 ease-out"
                    style={{ width: `${heroProgress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ANIMATED COUNT-UP HIGHLIGHT STAT BANNER */}
        <section aria-label="Platform Highlights" className="bg-paper border-b-2 border-ink reveal-section">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="border-l-4 border-[#FFD23F] pl-4">
              <p className="font-display text-3xl sm:text-4xl text-[#FFD23F]">
                <AnimatedCounter target={4} padTo={2} />
              </p>
              <p className="font-mono text-xs font-bold uppercase tracking-wider mt-1">
                CODING LANGUAGES
              </p>
            </div>
            <div className="border-l-4 border-[#2F80ED] pl-4">
              <p className="font-display text-3xl sm:text-4xl text-sky">
                <AnimatedCounter target={1080} suffix="P" />
              </p>
              <p className="font-mono text-xs font-bold uppercase tracking-wider mt-1">
                HD VIDEO &amp; SCREEN
              </p>
            </div>
            <div className="border-l-4 border-[#FFD23F] pl-4">
              <p className="font-display text-3xl sm:text-4xl text-[#FFD23F]">
                <AnimatedCounter target={2} padTo={2} />
              </p>
              <p className="font-mono text-xs font-bold uppercase tracking-wider mt-1">
                ROLE WORKSPACES
              </p>
            </div>
            <div className="border-l-4 border-[#2F80ED] pl-4">
              <p className="font-display text-3xl sm:text-4xl text-sky">
                <AnimatedCounter target={100} suffix="%" />
              </p>
              <p className="font-mono text-xs font-bold uppercase tracking-wider mt-1">
                LIVE SYNC ROOMS
              </p>
            </div>
          </div>
        </section>

        {/* STEPPED TIMELINE WITH GLOWING SQUARE NODES & AUTO-ADVANCE */}
        <section id="workflow" aria-labelledby="workflow-title" className="border-b-2 border-ink reveal-section">
          <div
            className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 space-y-10"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FFD23F]">
                  INTERACTIVE TIMELINE
                </p>
                <h2 id="workflow-title" className="font-display text-3xl sm:text-4xl uppercase mt-2">
                  HOW EVERY INTERVIEW FLOWS
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-ink rounded bg-paper font-mono text-[11px] font-bold uppercase shadow-pop-sm">
                {isPaused ? (
                  <>
                    <Pause className="w-3.5 h-3.5 text-[#FFD23F]" />
                    <span>PAUSED ON HOVER</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-sky" />
                    <span>AUTO-ADVANCING · HOVER TO PAUSE</span>
                  </>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {WORKFLOW_STEPS.map((item, idx) => {
                const active = activeStep === idx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`text-left p-5 border-2 rounded transition-all duration-200 ${
                      active
                        ? "bg-[#2F80ED] text-white border-[#FFD23F] shadow-[4px_4px_0_0_#FFD23F] -translate-y-1"
                        : "bg-paper border-ink hover:border-[#FFD23F] hover:-translate-y-0.5"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-10 h-10 rounded border-2 flex items-center justify-center font-mono text-xs font-bold tabular-nums ${
                          active
                            ? "bg-[#FFD23F] text-[#111111] border-[#111111] node-glow-active"
                            : "bg-fog text-ink border-[#2F80ED]"
                        }`}
                      >
                        {item.step}
                      </span>
                      <span className="hidden lg:block flex-1 border-t-2 border-dashed border-[#FFD23F]/60 mx-1" />
                      <span className="font-mono text-[10px] font-bold uppercase">
                        {active ? "ACTIVE" : "STEP"}
                      </span>
                    </div>
                    <p className="font-display text-base uppercase mt-4">{item.title}</p>
                    <p
                      className={`font-mono text-[10px] uppercase mt-1 ${
                        active ? "text-white/85" : "text-mid"
                      }`}
                    >
                      {item.meta}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="card card-interactive flex flex-col md:flex-row md:items-center justify-between gap-6 border-l-4 border-l-[#FFD23F]">
              <div className="space-y-2 max-w-2xl">
                <p className="font-mono text-xs font-bold text-[#FFD23F] uppercase tabular-nums">
                  PHASE {WORKFLOW_STEPS[activeStep].step} // {WORKFLOW_STEPS[activeStep].meta}
                </p>
                <h3 className="font-display text-2xl uppercase">
                  {WORKFLOW_STEPS[activeStep].title}
                </h3>
                <p className="text-sm text-mid leading-relaxed">
                  {WORKFLOW_STEPS[activeStep].description}
                </p>
              </div>
              <Link href={user ? (isRecruiter ? "/recruiter/dashboard" : "/dashboard") : "/login"} className="shrink-0">
                <Button variant="primary" arrow>
                  {user ? "Go to Workspace" : "Get Started"}
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* WORKSPACE CARDS */}
        <section id="tracks" aria-labelledby="tracks-title" className="border-b-2 border-ink reveal-section">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 space-y-8">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-sky">
                WORKSPACE OVERVIEW
              </p>
              <h2 id="tracks-title" className="font-display text-3xl sm:text-4xl uppercase mt-2">
                DESIGNED FOR CLARITY &amp; FOCUS
              </h2>
            </div>

            <div className={`grid gap-6 ${visibleWorkspaces.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}>
              {visibleWorkspaces.map((card) => (
                <article key={card.tier} className="card card-interactive flex flex-col justify-between gap-6 relative">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <span
                          className={`inline-block px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest border-2 rounded ${card.badgeClass}`}
                        >
                          {card.tier}
                        </span>
                        <h3 className="font-display text-2xl uppercase">{card.title}</h3>
                        <p className="font-mono text-xs font-bold uppercase tracking-wider text-sky">
                          {card.tagline}
                        </p>
                      </div>
                      <span className="font-display text-5xl leading-none tabular-nums text-[#FFD23F] select-none">
                        {card.num}
                      </span>
                    </div>

                    <p className="text-sm text-mid leading-relaxed">{card.summary}</p>

                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {card.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 border border-ink rounded bg-fog font-mono text-[10px] font-bold uppercase tracking-wider"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {card.role ? (
                    <Button
                      variant="secondary"
                      arrow
                      className="w-full"
                      onClick={() => launchDemoRoom(card.role, card.href)}
                    >
                      {card.cta}
                    </Button>
                  ) : (
                    <Link href={card.href} className="block">
                      <Button variant="secondary" arrow className="w-full">
                        {card.cta}
                      </Button>
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ZIGZAG PROGRESSION FLOW + ANIMATED EVALUATION BARS */}
        <section id="evaluation" aria-labelledby="evaluation-title" className="border-b-2 border-ink reveal-section">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 space-y-16">
            <div className="space-y-10">
              <div className="text-center max-w-2xl mx-auto">
                <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FFD23F]">
                  STEP BY STEP
                </p>
                <h2 id="evaluation-title" className="font-display text-3xl sm:text-4xl uppercase mt-2">
                  FROM CHECK-IN TO EVALUATION
                </h2>
              </div>

              <div className="space-y-6">
                {JOURNEY_STEPS.map((item) => (
                  <div key={item.num} className="grid md:grid-cols-12 items-center gap-4">
                    <div
                      className={
                        item.side === "left"
                          ? "md:col-span-5"
                          : "md:col-start-8 md:col-span-5"
                      }
                    >
                      <div className={`card card-interactive space-y-2 border-l-4 ${item.accent}`}>
                        <div className="flex items-center justify-between font-mono text-xs font-bold text-sky">
                          <span>{item.step}</span>
                          <span className="px-2 py-0.5 bg-[#FFD23F] text-[#111111] border border-[#111111] rounded tabular-nums">
                            {item.num}
                          </span>
                        </div>
                        <h3 className="font-display text-lg uppercase">{item.title}</h3>
                        <p className="text-sm text-mid leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div ref={rubricRef} className="max-w-4xl mx-auto space-y-6 pt-4">
              <div className="text-center space-y-2">
                <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-sky">
                  SCORING WEIGHTS
                </p>
                <h2 className="font-display text-3xl sm:text-4xl uppercase">
                  HOW SESSIONS ARE EVALUATED
                </h2>
              </div>

              <div className="space-y-4">
                {EVALUATION_WEIGHTS.map((row, idx) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                      <span>{row.label}</span>
                      <span className="tabular-nums text-[#FFD23F]">{row.pct}%</span>
                    </div>
                    <div className="w-full h-3.5 bg-paper border-2 border-ink rounded overflow-hidden p-0.5">
                      <div
                        className="h-full progress-striped rounded-sm transition-all duration-1000 ease-out"
                        style={{
                          width: rubricVisible ? `${row.pct}%` : "0%",
                          transitionDelay: `${idx * 120}ms`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SMOOTH ACCORDION FAQS */}
        <section id="faqs" aria-labelledby="faqs-title" className="reveal-section">
          <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-16 space-y-8">
            <div className="text-center space-y-2">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FFD23F]">
                COMMON QUESTIONS
              </p>
              <h2 id="faqs-title" className="font-display text-3xl sm:text-4xl uppercase">
                FREQUENTLY ASKED QUESTIONS
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className={`border-2 rounded bg-paper transition-colors ${
                      isOpen ? "border-[#FFD23F] shadow-[3px_3px_0_0_#2F80ED]" : "border-ink hover:border-[#FFD23F]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
                    >
                      <span className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider">
                        <span className="text-[#FFD23F] mr-3 tabular-nums">
                          {String(idx + 1).padStart(2, "0")}.
                        </span>
                        {item.q}
                      </span>
                      <span className="w-7 h-7 border border-ink rounded bg-fog flex items-center justify-center shrink-0 text-[#FFD23F]">
                        {isOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                    <div className={`accordion-body ${isOpen ? "is-open" : ""}`}>
                      <div className="accordion-inner">
                        <p className="px-5 pb-4 pt-2 text-sm text-mid leading-relaxed border-t border-line">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
