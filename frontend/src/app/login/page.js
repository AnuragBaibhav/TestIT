"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { validateEmail, validatePassword } from "@/utils/validators";
import { startDemoSession } from "@/lib/demo-data";
import { useUserStore } from "@/store/userStore";
import { useAuth } from "@/hooks/useAuth";

export default function LoginPage() {
  const router = useRouter();
  const { user, role, loading, login } = useAuth();
  const setDemoUser = useUserStore((state) => state.setDemoUser);
  const [roleChoice, setRoleChoice] = useState("candidate");
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const getRedirectTarget = (fallback) => {
    if (typeof window === "undefined") return fallback;
    const param = new URLSearchParams(window.location.search).get("redirect");
    return param && param.startsWith("/") ? param : fallback;
  };

  useEffect(() => {
    if (!loading && user) {
      const actualRole = role || user.role;
      const defaultPath =
        actualRole === "recruiter" || actualRole === "admin"
          ? "/recruiter/dashboard"
          : "/dashboard";
      router.replace(getRedirectTarget(defaultPath));
    }
  }, [loading, user, role, router]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!validateEmail(form.email)) {
      return setError("Enter a valid email address.");
    }
    const passwordError = validatePassword(form.password);
    if (passwordError) return setError(passwordError);

    setSubmitting(true);
    try {
      const data = await login({ ...form, role: roleChoice });
      const actualRole = data?.user?.role || roleChoice;
      const defaultPath =
        actualRole === "recruiter" || actualRole === "admin"
          ? "/recruiter/dashboard"
          : "/dashboard";
      router.replace(getRedirectTarget(defaultPath));
    } catch (err) {
      const isNetworkDown = !err?.status;
      setError(
        isNetworkDown
          ? "Cannot connect to backend server (http://localhost:5000). Start the backend or use a demo room below."
          : err?.message || "Invalid email or password.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const enterDemo = (demoRole, targetPath = null) => {
    setDemoUser(demoRole);
    startDemoSession(demoRole);
    const defaultPath =
      demoRole === "recruiter" ? "/recruiter/dashboard" : "/dashboard";
    router.replace(targetPath || getRedirectTarget(defaultPath));
  };

  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-64px)] bg-dot-grid flex items-center justify-center p-6">
        <Card className="w-full max-w-md space-y-6">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-sky">
              PORTAL ACCESS // AUTH
            </p>
            <h1 className="font-display text-3xl uppercase mt-2 text-ink">Sign In</h1>
            <p className="text-mid mt-1 text-sm">
              Choose your role to enter TestIT.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setRoleChoice("candidate")}
              className={`p-2.5 font-mono text-xs font-bold uppercase border-2 rounded transition ${
                roleChoice === "candidate"
                  ? "bg-[#2F80ED] text-white border-[#3B82F6] shadow-[2px_2px_0_0_#1D4ED8]"
                  : "bg-fog text-ink border-ink hover:border-[#2F80ED]"
              }`}
            >
              Test Taker
            </button>
            <button
              type="button"
              onClick={() => setRoleChoice("recruiter")}
              className={`p-2.5 font-mono text-xs font-bold uppercase border-2 rounded transition ${
                roleChoice === "recruiter"
                  ? "bg-pop text-[#111111] border-[#111111] shadow-[2px_2px_0_0_#111111]"
                  : "bg-fog text-ink border-ink hover:border-[#2F80ED]"
              }`}
            >
              Examiner
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              placeholder="name@company.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            {error && <p className="text-xs font-bold text-coral">{error}</p>}
            <Button type="submit" variant="primary" arrow className="w-full" disabled={submitting}>
              {submitting
                ? "Signing in..."
                : `Sign in as ${roleChoice === "recruiter" ? "Examiner" : "Test Taker"}`}
            </Button>
          </form>

          <div className="pt-5 border-t-2 border-line space-y-2.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-mid text-center">
              Instant Demo Workspaces
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant="secondary"
                type="button"
                onClick={() => enterDemo("candidate", "/interview/demo-session-fullstack")}
              >
                Coding CLI Room
              </Button>
              <Button
                size="sm"
                variant="secondary"
                type="button"
                onClick={() => enterDemo("recruiter", "/recruiter/sessions/demo-session-fullstack")}
              >
                Examiner Console
              </Button>
            </div>
          </div>

          <p className="text-sm text-center text-mid">
            New to TestIT?{" "}
            <Link href="/register" className="font-bold text-sky hover:underline">
              Create an account
            </Link>
          </p>
        </Card>
      </main>
    </>
  );
}
