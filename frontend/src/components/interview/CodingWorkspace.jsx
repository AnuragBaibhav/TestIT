"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { Terminal, Play, CheckCircle2, RotateCcw, BookOpen, Copy, Check } from "lucide-react";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Tabs from "@/components/ui/Tabs";
import { DEMO_PROBLEMS } from "@/lib/demo-data";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center bg-[#1e1e1e] text-pop font-mono text-sm font-bold">
      Loading Code Platform...
    </div>
  ),
});

const LANGUAGES = [
  {
    id: "javascript",
    label: "JavaScript (Node)",
    file: "solution.js",
    runCmd: "node solution.js",
    defaultCode:
      "// Write your JavaScript solution\nfunction solution(input) {\n  return input;\n}\nconsole.log('Ready!');\n",
  },
  {
    id: "python",
    label: "Python 3",
    file: "solution.py",
    runCmd: "python3 solution.py",
    defaultCode:
      "# Write your Python solution\ndef solution(data):\n    return data\n\nprint('Ready!')\n",
  },
  {
    id: "java",
    label: "Java 17",
    file: "Solution.java",
    runCmd: "javac Solution.java && java Solution",
    defaultCode:
      'import java.util.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n        System.out.println("Ready!");\n    }\n}\n',
  },
  {
    id: "cpp",
    label: "C++ 17",
    file: "solution.cpp",
    runCmd: "g++ -std=c++17 solution.cpp -o app && ./app",
    defaultCode:
      '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Ready!" << endl;\n    return 0;\n}\n',
  },
];

export default function CodingWorkspace({
  problems = DEMO_PROBLEMS,
  activeProblem = null,
  onSelectProblem,
  onRunCode,
  onSubmitCode,
  runningCode = false,
  submittingCode = false,
  testResults = [],
  initialCode = "",
  initialLanguage = "javascript",
  onCodeChange,
  onLanguageChange,
  readOnly = false,
}) {
  const problemList = problems?.length ? problems : DEMO_PROBLEMS;
  const currentProblem = activeProblem || problemList[0];

  const [language, setLanguage] = useState(initialLanguage);
  const [code, setCode] = useState(
    initialCode ||
      currentProblem?.starterCode?.[initialLanguage] ||
      LANGUAGES.find((l) => l.id === initialLanguage)?.defaultCode ||
      "",
  );
  const [theme, setTheme] = useState("vs-dark");
  const [stdin, setStdin] = useState("");
  const [output, setOutput] = useState(null);
  const [activeTab, setActiveTab] = useState("cli");
  const [fontSize, setFontSize] = useState(14);
  const [showProblemPane, setShowProblemPane] = useState(true);
  const [copied, setCopied] = useState(false);

  // Interactive CLI Terminal State
  const [cliInput, setCliInput] = useState("");
  const [cliHistory, setCliHistory] = useState([
    { type: "system", text: "TestIT Coding Platform CLI v2.0 — Connected to sandbox runtime" },
    { type: "system", text: "Type 'help' for commands, 'run' to execute code, 'test' to run test cases, 'submit' to submit." },
  ]);
  const [cmdHistory, setCmdHistory] = useState([]);
  const [cmdHistoryIdx, setCmdHistoryIdx] = useState(-1);
  const cliEndRef = useRef(null);

  const appendCli = useCallback((lines) => {
    setCliHistory((prev) => [...prev.slice(-150), ...lines]);
  }, []);

  useEffect(() => {
    cliEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [cliHistory]);

  // Sync starter code when problem changes from Examiner push or problem dropdown
  useEffect(() => {
    if (!currentProblem) return;
    const starter = currentProblem.starterCode?.[language];
    if (starter) {
      setCode(starter);
      onCodeChange?.(starter);
    }
    appendCli([
      {
        type: "info",
        text: `[problem] Loaded "${currentProblem.title}" (${currentProblem.difficulty || "Standard"})`,
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProblem?.id]);

  const handleLanguageChange = useCallback(
    (newLang) => {
      setLanguage(newLang);
      const nextStarter =
        currentProblem?.starterCode?.[newLang] ||
        LANGUAGES.find((l) => l.id === newLang)?.defaultCode ||
        "";
      setCode(nextStarter);
      onLanguageChange?.(newLang);
      onCodeChange?.(nextStarter);
      appendCli([{ type: "info", text: `[env] Switched runtime to ${newLang}` }]);
    },
    [currentProblem, onLanguageChange, onCodeChange, appendCli],
  );

  const handleCodeChange = useCallback(
    (value) => {
      const next = value || "";
      setCode(next);
      onCodeChange?.(next);
    },
    [onCodeChange],
  );

  const executeRun = useCallback(
    async (customStdin = stdin, commandLabel = null) => {
      const langInfo = LANGUAGES.find((l) => l.id === language);
      const label = commandLabel || langInfo?.runCmd || `run ${language}`;
      appendCli([{ type: "cmd", text: `$ ${label}` }]);
      setOutput({ loading: true });

      try {
        const result = await onRunCode?.(code, language, customStdin, currentProblem?.id);
        setOutput(result);
        const lines = [];
        if (result?.stdout) lines.push({ type: "stdout", text: result.stdout });
        if (result?.stderr) lines.push({ type: "stderr", text: result.stderr });
        if (result?.timedOut) lines.push({ type: "stderr", text: "⏱ Execution timed out" });
        lines.push({
          type: result?.exitCode === 0 ? "success" : "stderr",
          text: `[exit ${result?.exitCode ?? 0} in ${result?.executionTimeMs ?? 0}ms]`,
        });
        appendCli(lines);
        return result;
      } catch (err) {
        const msg = err?.message || "Execution failed";
        setOutput({ stderr: msg, exitCode: 1 });
        appendCli([{ type: "stderr", text: msg }]);
        return null;
      }
    },
    [code, language, stdin, currentProblem, onRunCode, appendCli],
  );

  const executeSubmit = useCallback(
    async (switchTab = false) => {
      if (switchTab) setActiveTab("tests");
      appendCli([{ type: "cmd", text: `$ testit submit --problem=${currentProblem?.id || "custom"} --lang=${language}` }]);
      try {
        const res = await onSubmitCode?.(code, language, currentProblem?.id, currentProblem?.testCases);
        const results = res?.results || [];
        if (results.length > 0) {
          const lines = results.map((tc, i) => ({
            type: tc.passed ? "success" : "stderr",
            text: `  ${tc.passed ? "✓ PASS" : "✗ FAIL"} Test #${tc.id || i + 1}: expected=${tc.expected} got=${tc.got}`,
          }));
          const passed = results.filter((r) => r.passed).length;
          lines.push({
            type: passed === results.length ? "success" : "info",
            text: `Summary: ${passed}/${results.length} test cases passed.`,
          });
          appendCli(lines);
        }
        return res;
      } catch (err) {
        const msg = err?.message || "Submission failed";
        appendCli([{ type: "stderr", text: msg }]);
        return null;
      }
    },
    [code, language, currentProblem, onSubmitCode, appendCli],
  );

  const handleReset = useCallback(() => {
    const starter =
      currentProblem?.starterCode?.[language] ||
      LANGUAGES.find((l) => l.id === language)?.defaultCode ||
      "";
    setCode(starter);
    onCodeChange?.(starter);
    setOutput(null);
    appendCli([{ type: "info", text: "[workspace] Reset buffer to starter template." }]);
  }, [currentProblem, language, onCodeChange, appendCli]);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleCliCommand = async (raw) => {
    const cmd = raw.trim();
    if (!cmd) return;
    setCmdHistory((prev) => [cmd, ...prev.slice(0, 40)]);
    setCmdHistoryIdx(-1);
    setCliInput("");

    const lower = cmd.toLowerCase();

    if (lower === "clear" || lower === "cls") {
      setCliHistory([]);
      return;
    }

    if (lower === "help") {
      appendCli([
        { type: "cmd", text: `$ ${cmd}` },
        { type: "info", text: "Available CLI commands:" },
        { type: "system", text: "  run | node solution.js | python3 solution.py  Execute current editor code" },
        { type: "system", text: "  test | submit                               Run & submit all problem test cases" },
        { type: "system", text: "  stdin <text>                                Set custom stdin input" },
        { type: "system", text: "  lang <javascript|python|java|cpp>           Switch active language" },
        { type: "system", text: "  ls                                          List workspace files" },
        { type: "system", text: "  cat                                         Print current buffer preview" },
        { type: "system", text: "  reset                                       Reset to starter template" },
        { type: "system", text: "  clear                                       Clear terminal output" },
      ]);
      return;
    }

    if (lower === "ls") {
      const file = LANGUAGES.find((l) => l.id === language)?.file || "solution.js";
      appendCli([
        { type: "cmd", text: `$ ${cmd}` },
        { type: "stdout", text: `${file}   tests.json   README.md` },
      ]);
      return;
    }

    if (lower.startsWith("cat")) {
      appendCli([
        { type: "cmd", text: `$ ${cmd}` },
        { type: "stdout", text: code.split("\n").slice(0, 20).join("\n") },
      ]);
      return;
    }

    if (lower.startsWith("stdin ")) {
      const nextIn = cmd.slice(6);
      setStdin(nextIn);
      appendCli([
        { type: "cmd", text: `$ ${cmd}` },
        { type: "info", text: `[stdin] Updated stdin (${nextIn.length} chars)` },
      ]);
      return;
    }

    if (lower.startsWith("lang ")) {
      const arg = lower.slice(5).trim();
      const map = { js: "javascript", javascript: "javascript", py: "python", python: "python", java: "java", cpp: "cpp", "c++": "cpp" };
      if (map[arg]) {
        handleLanguageChange(map[arg]);
      } else {
        appendCli([
          { type: "cmd", text: `$ ${cmd}` },
          { type: "stderr", text: `Unknown language "${arg}". Try: javascript, python, java, cpp` },
        ]);
      }
      return;
    }

    if (lower === "reset") {
      appendCli([{ type: "cmd", text: `$ ${cmd}` }]);
      handleReset();
      return;
    }

    if (lower === "test" || lower === "submit" || lower === "testit submit") {
      await executeSubmit(false);
      return;
    }

    if (
      lower === "run" ||
      lower.startsWith("node ") ||
      lower.startsWith("python") ||
      lower.startsWith("javac") ||
      lower.startsWith("java ") ||
      lower.startsWith("g++") ||
      lower === "./app"
    ) {
      await executeRun(stdin, cmd);
      return;
    }

    appendCli([
      { type: "cmd", text: `$ ${cmd}` },
      { type: "stderr", text: `Command not found: ${cmd}. Type 'help' for available commands.` },
    ]);
  };

  const handleCliKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleCliCommand(cliInput);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdHistory.length > 0) {
        const nextIdx = Math.min(cmdHistoryIdx + 1, cmdHistory.length - 1);
        setCmdHistoryIdx(nextIdx);
        setCliInput(cmdHistory[nextIdx]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (cmdHistoryIdx > 0) {
        const nextIdx = cmdHistoryIdx - 1;
        setCmdHistoryIdx(nextIdx);
        setCliInput(cmdHistory[nextIdx]);
      } else {
        setCmdHistoryIdx(-1);
        setCliInput("");
      }
    }
  };

  const activeLangMeta = LANGUAGES.find((l) => l.id === language) || LANGUAGES[0];

  return (
    <div className="flex flex-col h-full border-2 border-ink rounded-lg overflow-hidden bg-paper">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-fog border-b-2 border-ink shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowProblemPane((v) => !v)}
            className={`h-8 px-2.5 text-xs font-bold border-2 border-ink rounded flex items-center gap-1.5 ${
              showProblemPane ? "bg-pop" : "bg-paper"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Problem
          </button>

          <select
            value={currentProblem?.id || ""}
            onChange={(e) => {
              const found = problemList.find((p) => p.id === e.target.value);
              if (found) onSelectProblem?.(found);
            }}
            className="h-8 px-2 text-xs font-bold bg-paper border-2 border-ink rounded shadow-hard-sm cursor-pointer max-w-[170px]"
            disabled={readOnly}
          >
            {problemList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.difficulty})
              </option>
            ))}
          </select>

          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="h-8 px-2 text-xs font-bold bg-paper border-2 border-ink rounded shadow-hard-sm cursor-pointer"
            disabled={readOnly}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>

          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="h-8 px-2 text-xs font-bold bg-paper border-2 border-ink rounded cursor-pointer"
          >
            <option value="vs-dark">Dark</option>
            <option value="light">Light</option>
          </select>

          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(11, s - 1))}
              className="w-6 h-6 flex items-center justify-center bg-paper border-2 border-ink rounded text-xs font-bold"
            >
              −
            </button>
            <span className="text-xs font-mono font-bold w-5 text-center">{fontSize}</span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(22, s + 1))}
              className="w-6 h-6 flex items-center justify-center bg-paper border-2 border-ink rounded text-xs font-bold"
            >
              +
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyCode}
            className="h-8 px-2 text-xs font-bold bg-paper border-2 border-ink rounded flex items-center gap-1"
            title="Copy code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-mint" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <Button size="sm" variant="secondary" onClick={handleReset} disabled={readOnly}>
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </Button>
          <Button
            size="sm"
            variant="ai"
            onClick={() => {
              setActiveTab("cli");
              executeRun(stdin);
            }}
            disabled={runningCode || readOnly}
          >
            <Play className="w-3.5 h-3.5" />
            {runningCode ? "Running..." : "Run"}
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => executeSubmit(true)}
            disabled={submittingCode || readOnly}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {submittingCode ? "Testing..." : "Submit"}
          </Button>
        </div>
      </div>

      {/* Middle Section: Problem Description + Monaco Editor */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {showProblemPane && currentProblem && (
          <div className="w-[260px] lg:w-[290px] shrink-0 border-r-2 border-ink bg-paper overflow-y-auto p-3 text-sm space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-base">{currentProblem.title}</h3>
                <Chip variant={currentProblem.difficulty === "Easy" ? "success" : "warning"}>
                  {currentProblem.difficulty || "Medium"}
                </Chip>
              </div>
              {currentProblem.category && (
                <p className="text-[11px] font-bold uppercase text-sky mt-1">{currentProblem.category}</p>
              )}
            </div>
            <p className="text-xs leading-relaxed whitespace-pre-wrap text-ink">
              {currentProblem.description}
            </p>
            {currentProblem.examples?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-mid">Examples</p>
                {currentProblem.examples.map((ex, i) => (
                  <div key={i} className="p-2 bg-fog border border-ink rounded font-mono text-[11px]">
                    <p><span className="font-bold">In:</span> {ex.input}</p>
                    <p><span className="font-bold">Out:</span> {ex.output}</p>
                  </div>
                ))}
              </div>
            )}
            {currentProblem.constraints?.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase text-mid mb-1">Constraints</p>
                <ul className="list-disc pl-4 text-xs space-y-0.5 text-mid font-mono">
                  {currentProblem.constraints.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <div className="px-3 py-1 bg-[#1e1e1e] text-paper/70 border-b border-paper/10 flex items-center justify-between text-[11px] font-mono">
            <span>~/workspace/{activeLangMeta.file}</span>
            <span>{code.split("\n").length} lines · {language.toUpperCase()}</span>
          </div>
          <div className="flex-1 min-h-[200px]">
            <MonacoEditor
              height="100%"
              language={language === "cpp" ? "cpp" : language}
              value={code}
              theme={theme}
              onChange={handleCodeChange}
              options={{
                fontFamily: "JetBrains Mono, Consolas, monospace",
                fontSize,
                lineHeight: fontSize + 7,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 10 },
                automaticLayout: true,
                tabSize: language === "python" ? 4 : 2,
                wordWrap: "on",
                readOnly,
                renderLineHighlight: "all",
                bracketPairColorization: { enabled: true },
                suggestOnTriggerCharacters: true,
              }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Panel: Interactive CLI Terminal / Output / Test Cases / Stdin */}
      <div className="border-t-2 border-ink bg-fog shrink-0">
        <div className="flex items-center justify-between px-3 py-1 border-b-2 border-ink">
          <Tabs
            tabs={[
              { id: "cli", label: ">_ CLI Terminal" },
              {
                id: "tests",
                label: `Tests ${
                  testResults.length > 0
                    ? `(${testResults.filter((t) => t.passed).length}/${testResults.length})`
                    : ""
                }`,
              },
              { id: "output", label: "Output" },
              { id: "stdin", label: "Stdin" },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
          {activeTab === "cli" && (
            <button
              type="button"
              onClick={() => setCliHistory([])}
              className="text-xs font-bold px-2 py-0.5 bg-paper border-2 border-ink rounded hover:bg-pop"
            >
              Clear CLI
            </button>
          )}
        </div>

        <div className="h-[175px] overflow-hidden">
          {activeTab === "cli" && (
            <div className="h-full flex flex-col bg-[#111111] text-paper font-mono text-xs">
              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {cliHistory.map((item, idx) => (
                  <pre
                    key={idx}
                    className={`whitespace-pre-wrap break-words ${
                      item.type === "cmd"
                        ? "text-pop font-bold"
                        : item.type === "stdout" || item.type === "success"
                          ? "text-mint"
                          : item.type === "stderr"
                            ? "text-coral"
                            : item.type === "info"
                              ? "text-sky"
                              : "text-paper/70"
                    }`}
                  >
                    {item.text}
                  </pre>
                ))}
                <div ref={cliEndRef} />
              </div>
              <div className="flex items-center gap-2 px-3 py-2 border-t border-paper/15 bg-[#18181b]">
                <Terminal className="w-3.5 h-3.5 text-mint shrink-0" />
                <span className="text-mint font-bold shrink-0">candidate@testit:~$</span>
                <input
                  type="text"
                  value={cliInput}
                  onChange={(e) => setCliInput(e.target.value)}
                  onKeyDown={handleCliKeyDown}
                  placeholder="run | test | submit | lang python | help"
                  className="flex-1 bg-transparent text-paper outline-none placeholder:text-paper/40"
                  disabled={readOnly}
                />
              </div>
            </div>
          )}

          {activeTab === "output" && (
            <div className="h-full overflow-y-auto p-3 font-mono text-sm bg-[#111111] text-paper">
              {output?.loading ? (
                <div className="flex items-center gap-2 text-sky font-bold">
                  <span className="inline-block w-4 h-4 border-2 border-sky border-t-transparent rounded-full animate-spin" />
                  Executing in sandbox...
                </div>
              ) : output ? (
                <>
                  {output.stdout && (
                    <pre className="whitespace-pre-wrap text-mint">{output.stdout}</pre>
                  )}
                  {output.stderr && (
                    <pre className="whitespace-pre-wrap text-coral mt-1">{output.stderr}</pre>
                  )}
                  {output.timedOut && (
                    <p className="text-coral font-bold mt-1">⏱ Time Limit Exceeded</p>
                  )}
                  {!output.stdout && !output.stderr && !output.timedOut && (
                    <p className="text-paper/60">Program finished with no output (exit {output.exitCode ?? 0}).</p>
                  )}
                </>
              ) : (
                <p className="text-paper/60">Click Run or type &apos;run&apos; in CLI Terminal to execute code.</p>
              )}
            </div>
          )}

          {activeTab === "tests" && (
            <div className="h-full overflow-y-auto p-3 space-y-2">
              {testResults.length > 0 ? (
                testResults.map((tc, i) => (
                  <div
                    key={tc.id || i}
                    className={`p-2 border-2 border-ink rounded text-xs font-mono ${
                      tc.passed ? "bg-mint/20" : "bg-coral/20"
                    }`}
                  >
                    <div className="flex justify-between font-bold items-center">
                      <span>Test #{tc.id || i + 1}</span>
                      <div className="flex items-center gap-2">
                        {tc.executionTimeMs !== undefined && (
                          <span className="text-[10px] text-mid">{tc.executionTimeMs}ms</span>
                        )}
                        <Chip variant={tc.passed ? "success" : "danger"}>
                          {tc.passed ? "PASS" : "FAIL"}
                        </Chip>
                      </div>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <p><span className="text-mid">Input:</span> {tc.input}</p>
                      <p><span className="text-mid">Expected:</span> {tc.expected}</p>
                      <p><span className="text-mid">Got:</span> {tc.got}</p>
                      {tc.stderr && <p className="text-coral">{tc.stderr}</p>}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-mid text-sm">Click Submit or type &apos;test&apos; in CLI to evaluate test cases.</p>
              )}
            </div>
          )}

          {activeTab === "stdin" && (
            <div className="h-full p-3">
              <textarea
                className="w-full h-full p-2 bg-paper border-2 border-ink rounded font-mono text-sm resize-none"
                placeholder="Enter custom stdin input passed to your program when clicking Run..."
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                disabled={readOnly}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
