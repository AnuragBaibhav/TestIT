"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { ENDPOINTS } from "@/constants/routes";
import { SOCKET_EVENTS } from "@/lib/socket";
import { useSessionStore } from "@/store/sessionStore";
import { useSocket } from "./useSocket";
import { isDemoMode } from "@/lib/demo-data";

function runLocalJsFallback(code, stdin = "", testCases = [], functionName = "") {
  const start = performance.now();
  const logs = [];
  const lines = String(stdin ?? "").split(/\r?\n/);
  let idx = 0;

  const consoleMock = {
    log: (...args) => logs.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ")),
    error: (...args) => logs.push(args.join(" ")),
    warn: (...args) => logs.push(args.join(" ")),
  };

  if (Array.isArray(testCases) && testCases.length > 0) {
    const results = testCases.map((tc, i) => {
      try {
        const fn = new Function(
          "console",
          "readline",
          `${code}\nconst __fn = typeof ${functionName || "solution"} === 'function' ? ${functionName || "solution"} : (typeof twoSum === 'function' ? twoSum : (typeof isValid === 'function' ? isValid : (typeof search === 'function' ? search : (typeof maxSubArray === 'function' ? maxSubArray : (typeof solution === 'function' ? solution : null)))));\nreturn __fn ? JSON.stringify(__fn(${tc.input})) : '';`,
        );
        const got = String(fn(consoleMock, () => "") ?? "").replace(/\s+/g, "");
        const expected = String(tc.expected ?? "").replace(/\s+/g, "");
        return {
          id: tc.id || i + 1,
          input: tc.displayInput || tc.input,
          expected,
          got,
          passed: got === expected,
          executionTimeMs: Math.round(performance.now() - start),
        };
      } catch (err) {
        return {
          id: tc.id || i + 1,
          input: tc.displayInput || tc.input,
          expected: String(tc.expected ?? ""),
          got: `Error: ${err.message}`,
          passed: false,
          stderr: err.message,
        };
      }
    });
    return {
      type: "testCases",
      results,
      passedCount: results.filter((r) => r.passed).length,
      totalCount: results.length,
    };
  }

  try {
    const fn = new Function("console", "readline", "INPUT", `${code}\n`);
    fn(consoleMock, () => (idx < lines.length ? lines[idx++] : ""), stdin);
    return {
      type: "freeRun",
      stdout: logs.join("\n"),
      stderr: "",
      exitCode: 0,
      timedOut: false,
      executionTimeMs: Math.round(performance.now() - start),
    };
  } catch (err) {
    return {
      type: "freeRun",
      stdout: logs.join("\n"),
      stderr: err.message,
      exitCode: 1,
      timedOut: false,
      executionTimeMs: Math.round(performance.now() - start),
    };
  }
}

export function useInterviewSession(sessionId, { enableIntegrity = true } = {}) {
  const socket = useSocket(sessionId);
  const store = useSessionStore();
  const { tickTimer, incrementIntegrity, setCodeOutput, setTestResults } = store;
  const [runningCode, setRunningCode] = useState(false);
  const [submittingCode, setSubmittingCode] = useState(false);

  useEffect(() => {
    const interval = setInterval(tickTimer, 1000);
    return () => clearInterval(interval);
  }, [tickTimer]);

  useEffect(() => {
    if (!enableIntegrity || !sessionId) return undefined;
    const logIntegrityEvent = async (eventType, details = {}) => {
      incrementIntegrity(eventType);
      socket?.emit(SOCKET_EVENTS.INTEGRITY_EVENT, {
        sessionId,
        eventType,
        timestamp: new Date().toISOString(),
        details,
      });
      if (!isDemoMode()) {
        try {
          await api.post(ENDPOINTS.SESSIONS.INTEGRITY(sessionId), {
            eventType,
            details,
          });
        } catch {
          // Socket telemetry remains available
        }
      }
    };
    const onVisibility = () => document.hidden && logIntegrityEvent("tabSwitches");
    const onPaste = () => logIntegrityEvent("pasteEvents");
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("paste", onPaste);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("paste", onPaste);
    };
  }, [sessionId, socket, incrementIntegrity, enableIntegrity]);

  const runCode = useCallback(
    async (code, language = "javascript", stdin = "", problemId = null) => {
      setRunningCode(true);
      try {
        const res = await api.post(ENDPOINTS.SESSIONS.RUN_CODE(sessionId), {
          code,
          language,
          stdin,
          problemId,
        });
        setCodeOutput(res);
        socket?.emit(SOCKET_EVENTS.CODE_OUTPUT, { sessionId, output: res });
        return res;
      } catch (err) {
        if (language === "javascript") {
          const fallback = runLocalJsFallback(code, stdin);
          setCodeOutput(fallback);
          socket?.emit(SOCKET_EVENTS.CODE_OUTPUT, { sessionId, output: fallback });
          return fallback;
        }
        const msg = {
          type: "freeRun",
          stdout: "",
          stderr:
            err?.status === 401
              ? `Sign in with a backend account to execute ${language} in the server sandbox (JavaScript runs offline too).`
              : err?.message || `Could not reach backend sandbox for ${language}.`,
          exitCode: 1,
          timedOut: false,
          executionTimeMs: 0,
        };
        setCodeOutput(msg);
        return msg;
      } finally {
        setRunningCode(false);
      }
    },
    [sessionId, socket, setCodeOutput],
  );

  const submitCode = useCallback(
    async (code, language = "javascript", problemId = null, testCases = null) => {
      setSubmittingCode(true);
      try {
        const res = await api.post(ENDPOINTS.SESSIONS.SUBMIT_CODE(sessionId), {
          code,
          language,
          problemId,
          testCases,
        });
        if (Array.isArray(res?.results)) {
          setTestResults(res.results);
          socket?.emit(SOCKET_EVENTS.CODE_RESULT, {
            sessionId,
            results: res.results,
            passedCount: res.passedCount,
            totalCount: res.totalCount,
          });
        }
        return res;
      } catch (err) {
        if (language === "javascript") {
          const fallback = runLocalJsFallback(code, "", testCases || []);
          setTestResults(fallback.results || []);
          socket?.emit(SOCKET_EVENTS.CODE_RESULT, {
            sessionId,
            results: fallback.results || [],
            passedCount: fallback.passedCount,
            totalCount: fallback.totalCount,
          });
          return fallback;
        }
        throw err;
      } finally {
        setSubmittingCode(false);
      }
    },
    [sessionId, socket, setTestResults],
  );

  const endSession = useCallback(async () => {
    if (isDemoMode()) return { session: { id: sessionId } };
    try {
      return await api.post(ENDPOINTS.SESSIONS.END(sessionId));
    } catch {
      return { session: { id: sessionId } };
    }
  }, [sessionId]);

  const requestHint = useCallback(async () => {
    if (isDemoMode()) {
      return { hint: "Break the problem down and consider a Hash Map or Two-Pointer strategy for O(n) lookup." };
    }
    try {
      return await api.post(ENDPOINTS.SESSIONS.HINT(sessionId));
    } catch {
      return { hint: "Break the problem down and consider a Hash Map or Two-Pointer strategy for O(n) lookup." };
    }
  }, [sessionId]);

  return {
    ...store,
    runningCode,
    submittingCode,
    runCode,
    submitCode,
    requestHint,
    repeatQuestion: () => api.post(ENDPOINTS.SESSIONS.REPEAT_QUESTION(sessionId)),
    endSession,
  };
}
