"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Copy,
  Check,
  Send,
  ShieldAlert,
  Save,
  Code2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Tabs from "@/components/ui/Tabs";
import Toast from "@/components/ui/Toast";
import InvalidRoomCard from "@/components/ui/InvalidRoomCard";
import VideoCall from "@/components/interview/VideoCall";
import ChatPanel from "@/components/interview/ChatPanel";
import { api } from "@/lib/api";
import { ENDPOINTS, ROUTES } from "@/constants/routes";
import { useVideoCall } from "@/hooks/useVideoCall";
import { useUserStore } from "@/store/userStore";
import { getSocket, SOCKET_EVENTS } from "@/lib/socket";
import { formatDurationTimer } from "@/utils/formatters";
import { DEMO_PROBLEMS, DEMO_USER, isDemoMode } from "@/lib/demo-data";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center bg-[#1e1e1e] text-pop font-mono text-sm font-bold">
      Loading Candidate Code Monitor...
    </div>
  ),
});

const RATING_CATEGORIES = [
  { id: "problem_solving", label: "Problem Solving" },
  { id: "code_quality", label: "Code Quality" },
  { id: "communication", label: "Communication" },
  { id: "technical_knowledge", label: "Technical Depth" },
  { id: "time_management", label: "Time & Debugging" },
];

export default function ExaminerSessionPage() {
  const { sessionId } = useParams();
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const examinerName =
    user?.role === "recruiter" || user?.role === "admin"
      ? user.name
      : "Examiner";

  const videoCall = useVideoCall({
    sessionId,
    userName: examinerName,
    userRole: "examiner",
  });

  const [session, setSession] = useState(null);
  const [problems, setProblems] = useState(DEMO_PROBLEMS);
  const [socket, setSocket] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [toast, setToast] = useState(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [candidateCode, setCandidateCode] = useState("// Waiting for Test Taker to start coding...");
  const [candidateLanguage, setCandidateLanguage] = useState("javascript");
  const [codeLastSynced, setCodeLastSynced] = useState(null);
  const [leftTab, setLeftTab] = useState("code");
  const [candidateOutput, setCandidateOutput] = useState(null);
  const [candidateTestResults, setCandidateTestResults] = useState([]);

  const [selectedProblemId, setSelectedProblemId] = useState(DEMO_PROBLEMS[0].id);
  const [customQuestion, setCustomQuestion] = useState("");
  const [pushTargetMode, setPushTargetMode] = useState("coding");

  const [middleTab, setMiddleTab] = useState("chat");
  const [chatMessages, setChatMessages] = useState([]);
  const [transcript, setTranscript] = useState([]);
  const [integrityAlerts, setIntegrityAlerts] = useState([]);

  const [notes, setNotes] = useState("");
  const [ratings, setRatings] = useState({});
  const [ratingComment, setRatingComment] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [decision, setDecision] = useState("Pending");
  const [roomState, setRoomState] = useState("loading");
  const [roomError, setRoomError] = useState("");
  const [endingSession, setEndingSession] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchExaminerSession = useCallback(async () => {
    if (isDemoMode()) {
      if (sessionId !== "demo-session-fullstack") {
        setRoomState("invalid");
        setRoomError("Invalid demo room code. Open demo-session-fullstack or return to Examiner Dashboard.");
        return;
      }
      setRoomState("valid");
      setSession({
        roleTitle: "Demo Coding & Video Interview",
        candidateId: DEMO_USER,
      });
      return;
    }

    try {
      const data = await api.get(ENDPOINTS.RECRUITER.SESSION(sessionId));
      setRoomState("valid");
      const s = data?.session;
      if (s) {
        setSession(s);
        if (s.latestCode?.code) {
          setCandidateCode(s.latestCode.code);
          setCandidateLanguage(s.latestCode.language || "javascript");
        }
        if (s.examinerNotes?.length) {
          setNotes(s.examinerNotes[s.examinerNotes.length - 1].text || "");
        }
        if (s.examinerRatings?.length) {
          const map = {};
          for (const r of s.examinerRatings) map[r.category] = r.score;
          setRatings(map);
        }
        if (s.recruiterDecision?.decision) {
          setDecision(s.recruiterDecision.decision);
        }
        if (Array.isArray(s.chatHistory) && s.chatHistory.length > 0) {
          setChatMessages(s.chatHistory);
        }
        if (Array.isArray(s.transcript) && s.transcript.length > 0) {
          setTranscript(s.transcript);
        }
      }
      if (Array.isArray(data?.integrityLogs)) {
        setIntegrityAlerts(
          data.integrityLogs.map((l) => ({
            id: l._id,
            eventType: l.eventType,
            timestamp: l.createdAt,
          })),
        );
      }
      if (Array.isArray(data?.problems) && data.problems.length > 0) {
        setProblems(data.problems);
        setSelectedProblemId(data.currentProblem?.id || data.problems[0].id);
      }
    } catch (err) {
      if (err?.status === 404 || err?.status === 410 || err?.status === 400) {
        setRoomState("invalid");
        setRoomError(err?.message || "Invalid meeting link or room code.");
      } else {
        setRoomState("valid");
        setToast({ type: "error", message: err?.message || "Unable to load session from server." });
      }
    }
  }, [sessionId]);

  useEffect(() => {
    fetchExaminerSession();
  }, [fetchExaminerSession]);

  useEffect(() => {
    const sock = getSocket();
    if (!sock.connected) sock.connect();
    setSocket(sock);

    sock.emit(SOCKET_EVENTS.JOIN_SESSION, { sessionId });
    sock.emit(SOCKET_EVENTS.EXAMINER_JOINED, { sessionId, name: examinerName });

    const onCandidateJoined = () => {
      fetchExaminerSession();
      setToast({ type: "tip", message: "Test Taker joined the session." });
    };

    const onCodeSync = (data) => {
      if (data?.sessionId === sessionId && typeof data.code === "string") {
        setCandidateCode(data.code);
        setCodeLastSynced(new Date().toLocaleTimeString());
      }
    };

    const onLangChange = (data) => {
      if (data?.sessionId === sessionId && data.language) {
        setCandidateLanguage(data.language);
      }
    };

    const onCodeOutput = (data) => {
      if (data?.output) {
        setCandidateOutput(data.output);
      }
    };

    const onCodeResult = (data) => {
      if (Array.isArray(data?.results)) {
        setCandidateTestResults(data.results);
        setLeftTab("results");
        setToast({
          type: "tip",
          message: `Test Taker submitted: ${data.passedCount}/${data.totalCount} tests passed`,
        });
      }
    };

    const onChat = (msg) => {
      setChatMessages((prev) => [...prev, msg]);
    };

    const onTranscript = (entry) => {
      setTranscript((prev) => {
        if (entry?.id && prev.some((t) => t.id === entry.id)) return prev;
        return [...prev, entry];
      });
    };

    const onAgentQuestion = ({ entry }) => {
      if (entry) onTranscript(entry);
    };

    const onIntegrity = (evt) => {
      setIntegrityAlerts((prev) => [evt, ...prev]);
      setToast({
        type: "error",
        message: `Integrity alert: ${evt.eventType}`,
      });
    };

    sock.on("candidate:joined", onCandidateJoined);
    sock.on(SOCKET_EVENTS.CODE_SYNC, onCodeSync);
    sock.on(SOCKET_EVENTS.CODE_LANGUAGE_CHANGE, onLangChange);
    sock.on(SOCKET_EVENTS.CODE_OUTPUT, onCodeOutput);
    sock.on(SOCKET_EVENTS.CODE_RESULT, onCodeResult);
    sock.on(SOCKET_EVENTS.CHAT_MESSAGE, onChat);
    sock.on(SOCKET_EVENTS.TRANSCRIPT_FINAL, onTranscript);
    sock.on(SOCKET_EVENTS.AGENT_QUESTION, onAgentQuestion);
    sock.on(SOCKET_EVENTS.INTEGRITY_EVENT, onIntegrity);

    return () => {
      sock.emit(SOCKET_EVENTS.EXAMINER_LEFT, { sessionId });
      sock.off("candidate:joined", onCandidateJoined);
      sock.off(SOCKET_EVENTS.CODE_SYNC, onCodeSync);
      sock.off(SOCKET_EVENTS.CODE_LANGUAGE_CHANGE, onLangChange);
      sock.off(SOCKET_EVENTS.CODE_OUTPUT, onCodeOutput);
      sock.off(SOCKET_EVENTS.CODE_RESULT, onCodeResult);
      sock.off(SOCKET_EVENTS.CHAT_MESSAGE, onChat);
      sock.off(SOCKET_EVENTS.TRANSCRIPT_FINAL, onTranscript);
      sock.off(SOCKET_EVENTS.AGENT_QUESTION, onAgentQuestion);
      sock.off(SOCKET_EVENTS.INTEGRITY_EVENT, onIntegrity);
    };
  }, [sessionId, examinerName, fetchExaminerSession]);

  const sendChatMessage = useCallback(
    (text) => {
      const msg = {
        id: `msg_${Date.now()}`,
        sender: "examiner",
        senderName: examinerName,
        text,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        sessionId,
      };
      socket?.emit(SOCKET_EVENTS.CHAT_MESSAGE, msg);
      setChatMessages((prev) => [...prev, msg]);
    },
    [socket, sessionId, examinerName],
  );

  const handlePushProblem = () => {
    const problem = problems.find((p) => p.id === selectedProblemId);
    if (!problem) return;
    socket?.emit(SOCKET_EVENTS.EXAMINER_PUSH_PROBLEM, { sessionId, problem });
    setToast({ type: "success", message: `Assigned "${problem.title}" to Test Taker.` });
  };

  const handlePushQuestion = () => {
    if (!customQuestion.trim()) return;
    socket?.emit(SOCKET_EVENTS.EXAMINER_PUSH_QUESTION, {
      sessionId,
      question: customQuestion.trim(),
      mode: pushTargetMode,
    });
    setCustomQuestion("");
    setToast({ type: "success", message: "Prompt sent to Test Taker." });
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    if (isDemoMode()) {
      setSavingNotes(false);
      setToast({ type: "success", message: "Notes saved in demo session." });
      return;
    }
    try {
      await api.post(ENDPOINTS.RECRUITER.SESSION_NOTES(sessionId), { notes });
      setToast({ type: "success", message: "Private notes saved to database." });
    } catch (err) {
      setToast({ type: "error", message: err?.message || "Failed to save notes." });
    } finally {
      setSavingNotes(false);
    }
  };

  const handleRate = async (category, score) => {
    setRatings((prev) => ({ ...prev, [category]: score }));
    socket?.emit(SOCKET_EVENTS.EXAMINER_RATING, { sessionId, category, score });
    if (isDemoMode()) return;
    try {
      await api.post(ENDPOINTS.RECRUITER.SESSION_RATE(sessionId), {
        category,
        score,
        comment: ratingComment,
      });
    } catch (err) {
      setToast({ type: "error", message: err?.message || "Failed to save rating." });
    }
  };

  const handleDecision = async (nextDecision) => {
    setDecision(nextDecision);
    if (isDemoMode()) {
      setToast({ type: "success", message: `Decision marked: ${nextDecision}` });
      return;
    }
    try {
      await api.post(ENDPOINTS.RECRUITER.DECISION(sessionId), { decision: nextDecision });
      setToast({ type: "success", message: `Decision saved: ${nextDecision}` });
    } catch (err) {
      setToast({ type: "error", message: err?.message || "Failed to save decision." });
    }
  };

  const handleCopyCandidateLink = () => {
    if (typeof window === "undefined") return;
    const link = `${window.location.origin}/interview/${sessionId}/check-in`;
    navigator.clipboard?.writeText(link);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1800);
  };

  const handleEndMeet = async () => {
    videoCall.disconnectCall();
    if (isDemoMode()) {
      router.push(ROUTES.RECRUITER.DASHBOARD);
      return;
    }
    setEndingSession(true);
    try {
      await api.post(ENDPOINTS.RECRUITER.SESSION_END(sessionId), {});
      router.push(ROUTES.RECRUITER.REPORT(sessionId));
    } catch (err) {
      setToast({ type: "error", message: err?.message || "Could not end session cleanly." });
      setEndingSession(false);
    }
  };

  const candidate = session?.candidateId || null;
  const avgRating =
    Object.values(ratings).length > 0
      ? (Object.values(ratings).reduce((a, b) => a + b, 0) / Object.values(ratings).length).toFixed(1)
      : "—";

  if (roomState === "loading") {
    return (
      <main className="min-h-screen bg-dot-grid flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center font-mono text-xs uppercase text-mid">
          Loading Examiner Console...
        </Card>
      </main>
    );
  }

  if (roomState === "invalid") {
    return (
      <InvalidRoomCard
        roomId={sessionId}
        message={roomError}
        backHref={ROUTES.RECRUITER.DASHBOARD}
        backLabel="Examiner Dashboard"
      />
    );
  }

  return (
    <div className="h-screen flex flex-col bg-fog overflow-hidden">
      <header className="h-14 bg-ink text-paper border-b-2 border-ink px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2.5 py-0.5 bg-pop text-ink font-display border-2 border-paper rounded text-xs uppercase shrink-0">
            Examiner Console
          </span>
          <span className="font-bold text-sm truncate hidden sm:inline">
            {session?.roleTitle || "Technical Evaluation"}
          </span>
          <span className="text-paper/60 text-xs font-mono hidden md:inline">
            Room: {String(sessionId).slice(0, 14)}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyCandidateLink}
            className="h-8 px-2.5 bg-paper/10 hover:bg-paper/20 border border-paper/40 rounded text-xs font-bold inline-flex items-center gap-1.5 text-paper"
          >
            {copiedInvite ? <Check className="w-3.5 h-3.5 text-mint" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedInvite ? "Candidate Link Copied" : "Copy Test Taker Link"}
          </button>

          {integrityAlerts.length > 0 && (
            <Chip variant="danger">
              <ShieldAlert className="w-3 h-3" /> {integrityAlerts.length} Alerts
            </Chip>
          )}

          <div className="font-mono font-bold px-2.5 py-1 bg-paper/10 border border-paper/30 rounded text-xs">
            {formatDurationTimer(elapsedSeconds)}
          </div>

          <Button
            size="sm"
            variant="danger"
            onClick={handleEndMeet}
            disabled={endingSession}
          >
            {endingSession ? "Ending..." : "End Meet"}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              videoCall.disconnectCall();
              router.push(ROUTES.RECRUITER.DASHBOARD);
            }}
          >
            Exit
          </Button>
        </div>
      </header>

      <div className="flex-1 flex flex-col xl:flex-row gap-2.5 p-2.5 min-h-0 overflow-hidden">
        <div className="flex-[3] flex flex-col gap-2 min-w-0 min-h-0">
          <div className="bg-paper border-2 border-ink rounded-lg p-2.5 flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedProblemId}
              onChange={(e) => setSelectedProblemId(e.target.value)}
              className="h-8 px-2 text-xs font-bold bg-fog border-2 border-ink rounded"
            >
              {problems.map((p) => (
                <option key={p.id} value={p.id}>
                  Challenge: {p.title} ({p.difficulty})
                </option>
              ))}
            </select>
            <Button size="sm" variant="primary" onClick={handlePushProblem}>
              Push Challenge
            </Button>
            <div className="flex-1 flex items-center gap-1.5 min-w-[220px]">
              <input
                type="text"
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handlePushQuestion()}
                placeholder="Push custom question to Test Taker..."
                className="flex-1 h-8 px-2.5 text-xs bg-fog border-2 border-ink rounded"
              />
              <select
                value={pushTargetMode}
                onChange={(e) => setPushTargetMode(e.target.value)}
                className="h-8 px-1.5 text-xs font-bold bg-fog border-2 border-ink rounded"
              >
                <option value="coding">Coding</option>
                <option value="voice">Q&amp;A</option>
              </select>
              <Button size="sm" variant="ai" onClick={handlePushQuestion} disabled={!customQuestion.trim()}>
                <Send className="w-3.5 h-3.5" />
                Ask
              </Button>
            </div>
          </div>

          <div className="flex-1 flex flex-col border-2 border-ink rounded-lg overflow-hidden bg-paper min-h-0">
            <div className="px-3 py-1.5 bg-fog border-b-2 border-ink flex items-center justify-between gap-2 shrink-0">
              <Tabs
                tabs={[
                  { id: "code", label: "Live Code Mirror" },
                  {
                    id: "results",
                    label: `Test Runs (${candidateTestResults.filter((r) => r.passed).length}/${candidateTestResults.length})`,
                  },
                ]}
                activeTab={leftTab}
                onChange={setLeftTab}
              />
              <div className="flex items-center gap-2">
                <Chip variant="ai">
                  <Code2 className="w-3 h-3" /> {candidateLanguage}
                </Chip>
                <Chip variant={codeLastSynced ? "success" : "warning"}>
                  {codeLastSynced ? `Synced ${codeLastSynced}` : "Read-Only"}
                </Chip>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {leftTab === "code" ? (
                <div className="h-full flex flex-col">
                  <div className="flex-1 min-h-0">
                    <MonacoEditor
                      height="100%"
                      language={candidateLanguage === "cpp" ? "cpp" : candidateLanguage}
                      value={candidateCode}
                      theme="vs-dark"
                      options={{
                        fontFamily: "JetBrains Mono, Consolas, monospace",
                        fontSize: 13,
                        lineHeight: 21,
                        minimap: { enabled: false },
                        scrollBeyondLastLine: false,
                        readOnly: true,
                        padding: { top: 10 },
                        automaticLayout: true,
                        renderLineHighlight: "all",
                      }}
                    />
                  </div>
                  {candidateOutput && (
                    <div className="h-28 border-t-2 border-ink bg-[#111111] text-paper p-2.5 font-mono text-xs overflow-y-auto shrink-0">
                      <p className="text-sky font-bold mb-1">
                        Latest Candidate Execution (exit {candidateOutput.exitCode ?? 0}):
                      </p>
                      {candidateOutput.stdout && (
                        <pre className="text-mint whitespace-pre-wrap">{candidateOutput.stdout}</pre>
                      )}
                      {candidateOutput.stderr && (
                        <pre className="text-coral whitespace-pre-wrap">{candidateOutput.stderr}</pre>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-full overflow-y-auto p-3 space-y-2">
                  {candidateTestResults.length > 0 ? (
                    candidateTestResults.map((tc, i) => (
                      <div
                        key={tc.id || i}
                        className={`p-3 border-2 border-ink rounded font-mono text-xs ${
                          tc.passed ? "bg-mint/20" : "bg-coral/20"
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="flex items-center gap-1.5">
                            {tc.passed ? (
                              <CheckCircle2 className="w-4 h-4 text-mint" />
                            ) : (
                              <XCircle className="w-4 h-4 text-coral" />
                            )}
                            Test #{tc.id || i + 1}
                          </span>
                          <Chip variant={tc.passed ? "success" : "danger"}>
                            {tc.passed ? "PASS" : "FAIL"}
                          </Chip>
                        </div>
                        <p className="mt-1"><span className="text-mid">Input:</span> {tc.input}</p>
                        <p><span className="text-mid">Expected:</span> {tc.expected}</p>
                        <p><span className="text-mid">Got:</span> {tc.got}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-mid text-sm text-center py-6">
                      No test submissions from Test Taker yet.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex-[2] flex flex-col gap-2.5 min-w-0 min-h-0">
          <div className="h-[290px] xl:h-[300px] shrink-0">
            <VideoCall
              sessionId={sessionId}
              connected={videoCall.connected}
              connecting={videoCall.connecting}
              transportMode={videoCall.transportMode}
              mediaError={videoCall.mediaError}
              onConnect={videoCall.connectCall}
              onDisconnect={videoCall.disconnectCall}
              onToggleMic={videoCall.toggleMic}
              onToggleCamera={videoCall.toggleCamera}
              onToggleScreenShare={videoCall.toggleScreenShare}
              onToggleHandRaise={videoCall.toggleHandRaise}
              onToggleCaptions={videoCall.toggleCaptions}
              onSendReaction={videoCall.sendReaction}
              onSwitchAudioDevice={videoCall.switchAudioDevice}
              onSwitchVideoDevice={videoCall.switchVideoDevice}
              localStream={videoCall.localStream}
              screenStream={videoCall.screenStream}
              micEnabled={videoCall.micEnabled}
              cameraEnabled={videoCall.cameraEnabled}
              screenSharing={videoCall.screenSharing}
              handRaised={videoCall.handRaised}
              captionsEnabled={videoCall.captionsEnabled}
              liveCaption={videoCall.liveCaption}
              reactions={videoCall.reactions}
              participants={videoCall.participants}
              devices={videoCall.devices}
              selectedAudioId={videoCall.selectedAudioId}
              selectedVideoId={videoCall.selectedVideoId}
              currentUser="examiner"
              userName={examinerName}
            />
          </div>

          <div className="flex-1 flex flex-col border-2 border-ink rounded-lg overflow-hidden bg-paper min-h-0">
            <div className="px-3 py-1.5 bg-fog border-b-2 border-ink shrink-0">
              <Tabs
                tabs={[
                  { id: "chat", label: `Chat (${chatMessages.length})` },
                  { id: "transcript", label: `Transcript (${transcript.length})` },
                  { id: "integrity", label: `Proctor (${integrityAlerts.length})` },
                ]}
                activeTab={middleTab}
                onChange={setMiddleTab}
              />
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {middleTab === "chat" && (
                <ChatPanel
                  messages={chatMessages}
                  onSend={sendChatMessage}
                  currentUser="examiner"
                />
              )}

              {middleTab === "transcript" && (
                <div className="h-full overflow-y-auto p-3 space-y-2">
                  {transcript.length > 0 ? (
                    transcript.map((item, i) => (
                      <div key={item.id || item._id || i} className="p-2 border-2 border-ink rounded bg-fog text-sm">
                        <Chip variant={item.speaker === "ai" ? "ai" : "default"}>
                          {item.speaker === "ai" ? item.agent || "AI" : item.agent || "CANDIDATE"}
                        </Chip>
                        <p className="mt-1 text-sm">{item.text}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-mid text-sm text-center py-4">Waiting for spoken or written answers...</p>
                  )}
                </div>
              )}

              {middleTab === "integrity" && (
                <div className="h-full overflow-y-auto p-3 space-y-2">
                  {integrityAlerts.length > 0 ? (
                    integrityAlerts.map((evt, idx) => (
                      <div key={evt.id || idx} className="p-2 border-2 border-ink rounded bg-coral/20 text-xs flex justify-between">
                        <span className="font-bold uppercase">{evt.eventType}</span>
                        <span className="font-mono text-mid">
                          {new Date(evt.timestamp || Date.now()).toLocaleTimeString()}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-mint font-bold text-sm text-center py-4">
                      No integrity flags detected.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="w-full xl:w-[320px] shrink-0 flex flex-col gap-2.5 min-h-0 overflow-y-auto">
          <Card className="!p-3 shrink-0">
            {candidate ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-sky flex items-center justify-center border-2 border-ink font-bold text-ink shrink-0 overflow-hidden">
                    {candidate.avatarUrl ? (
                      <img src={candidate.avatarUrl} alt={candidate.name} className="w-full h-full object-cover" />
                    ) : (
                      candidate.name?.[0]?.toUpperCase() || "C"
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold truncate">{candidate.name}</p>
                    <p className="text-xs text-mid truncate">
                      {candidate.headline || candidate.email}
                    </p>
                  </div>
                </div>
                {candidate.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2.5">
                    {candidate.skills.slice(0, 5).map((skill) => (
                      <Chip key={skill}>{skill}</Chip>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div>
                <p className="font-bold text-sm">Awaiting Test Taker</p>
                <p className="text-xs text-mid mt-1">
                  {session?.invitedCandidateEmail
                    ? `Invited: ${session.invitedCandidateEmail}`
                    : "Share the Test Taker Link above so their real profile populates here."}
                </p>
              </div>
            )}
          </Card>

          <div className="flex-1 min-h-[150px] flex flex-col border-2 border-ink rounded-lg overflow-hidden bg-paper">
            <div className="px-3 py-1.5 bg-pop border-b-2 border-ink flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase">Private Notes (Examiner Only)</h3>
              <Button size="sm" variant="secondary" onClick={handleSaveNotes} disabled={savingNotes}>
                <Save className="w-3 h-3" />
                {savingNotes ? "Saving" : "Save"}
              </Button>
            </div>
            <textarea
              className="flex-1 p-2.5 bg-paper text-sm resize-none focus:outline-none"
              placeholder="Write private observations, strengths, red flags..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="border-2 border-ink rounded-lg overflow-hidden bg-paper shrink-0">
            <div className="px-3 py-1.5 bg-mint border-b-2 border-ink flex items-center justify-between">
              <h3 className="font-bold text-xs uppercase">Live Scorecard</h3>
              <span className="font-mono text-xs font-bold">Avg: {avgRating}/10</span>
            </div>
            <div className="p-3 space-y-2.5">
              {RATING_CATEGORIES.map((cat) => (
                <div key={cat.id}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold">{cat.label}</span>
                    <span className="text-xs font-mono font-bold text-sky">
                      {ratings[cat.id] || "—"}/10
                    </span>
                  </div>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                      <button
                        key={score}
                        type="button"
                        onClick={() => handleRate(cat.id, score)}
                        className={`flex-1 h-6 text-[10px] font-bold rounded border border-ink transition ${
                          (ratings[cat.id] || 0) >= score
                            ? "bg-pop text-ink"
                            : "bg-fog text-mid hover:bg-paper"
                        }`}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <input
                type="text"
                placeholder="Scorecard comment..."
                className="w-full h-8 px-2 text-xs bg-fog border-2 border-ink rounded"
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
              />
              <div className="pt-1 border-t border-line">
                <p className="text-[11px] font-bold uppercase text-mid mb-1.5">
                  Final Decision: <span className="text-ink">{decision}</span>
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDecision("HIRE")}
                    className={`h-7 text-xs font-bold border-2 border-ink rounded ${
                      decision === "HIRE" ? "bg-mint" : "bg-fog hover:bg-mint/40"
                    }`}
                  >
                    HIRE
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision("HOLD")}
                    className={`h-7 text-xs font-bold border-2 border-ink rounded ${
                      decision === "HOLD" ? "bg-pop" : "bg-fog hover:bg-pop/40"
                    }`}
                  >
                    HOLD
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision("NO_HIRE")}
                    className={`h-7 text-xs font-bold border-2 border-ink rounded ${
                      decision === "NO_HIRE" ? "bg-coral" : "bg-fog hover:bg-coral/40"
                    }`}
                  >
                    NO HIRE
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Toast type={toast?.type} message={toast?.message} onClose={() => setToast(null)} />
    </div>
  );
}
