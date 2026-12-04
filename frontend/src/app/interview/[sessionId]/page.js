"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Copy, Check, Lightbulb, Send, Code2, MessageSquare } from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Tabs from "@/components/ui/Tabs";
import Toast from "@/components/ui/Toast";
import InvalidRoomCard from "@/components/ui/InvalidRoomCard";
import CodingWorkspace from "@/components/interview/CodingWorkspace";
import VideoCall from "@/components/interview/VideoCall";
import ChatPanel from "@/components/interview/ChatPanel";
import { api } from "@/lib/api";
import { ENDPOINTS, ROUTES } from "@/constants/routes";
import { useInterviewSession } from "@/hooks/useInterviewSession";
import { useVideoCall } from "@/hooks/useVideoCall";
import { useSocket } from "@/hooks/useSocket";
import { useUserStore } from "@/store/userStore";
import { useSessionStore } from "@/store/sessionStore";
import { SOCKET_EVENTS } from "@/lib/socket";
import { formatDurationTimer } from "@/utils/formatters";
import { DEMO_PROBLEMS, DEMO_SESSION, isDemoMode } from "@/lib/demo-data";

export default function CandidateInterviewPage() {
  const { sessionId } = useParams();
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const session = useInterviewSession(sessionId, { enableIntegrity: true });
  const socket = useSocket(sessionId);

  const candidateName = user?.role === "candidate" ? user.name : "Test Taker";
  const videoCall = useVideoCall({
    sessionId,
    userName: candidateName,
    userRole: "candidate",
  });

  const [details, setDetails] = useState(null);
  const [problems, setProblems] = useState(DEMO_PROBLEMS);
  const [activeProblem, setActiveProblem] = useState(DEMO_PROBLEMS[0]);
  const [initialCode, setInitialCode] = useState("");
  const [initialLanguage, setInitialLanguage] = useState("javascript");
  const [viewMode, setViewMode] = useState("coding");
  const [answer, setAnswer] = useState("");
  const [rightTab, setRightTab] = useState("chat");
  const rightTabRef = useRef("chat");
  const [chatMessages, setChatMessages] = useState([]);
  const [unreadChat, setUnreadChat] = useState(0);
  const [hintText, setHintText] = useState("");
  const [toast, setToast] = useState(null);
  const [copiedId, setCopiedId] = useState(false);
  const [roomState, setRoomState] = useState("loading");
  const [roomError, setRoomError] = useState("");

  useEffect(() => {
    rightTabRef.current = rightTab;
  }, [rightTab]);

  // Load session, coding problems, transcript, chat history, and saved code from DB
  useEffect(() => {
    let active = true;
    if (isDemoMode()) {
      if (sessionId !== "demo-session-fullstack") {
        setRoomState("invalid");
        setRoomError("Invalid demo room link. Open demo-session-fullstack or enter a valid code.");
        return () => {
          active = false;
        };
      }
      setRoomState("valid");
      setDetails(DEMO_SESSION);
      setProblems(DEMO_PROBLEMS);
      setActiveProblem(DEMO_PROBLEMS[0]);
      return () => {
        active = false;
      };
    }

    api
      .get(ENDPOINTS.SESSIONS.BY_ID(sessionId))
      .then((data) => {
        if (!active) return;
        setRoomState("valid");
        const s = data?.session;
        if (s) {
          setDetails(s);
          const store = useSessionStore.getState();
          if (s.currentQuestion) store.setCurrentQuestion(s.currentQuestion);
          if (Array.isArray(s.transcript)) {
            for (const entry of s.transcript) {
              store.addTranscriptEntry({
                id: entry._id || `${entry.speaker}_${entry.timestamp}`,
                speaker: entry.speaker,
                agent: entry.agent,
                text: entry.text,
                timestamp: entry.timestamp,
              });
            }
          }
          if (Array.isArray(s.chatHistory) && s.chatHistory.length > 0) {
            setChatMessages(s.chatHistory);
          }
          if (s.latestCode?.code) {
            setInitialCode(s.latestCode.code);
            setInitialLanguage(s.latestCode.language || "javascript");
          }
        }
        if (Array.isArray(data?.problems) && data.problems.length > 0) {
          setProblems(data.problems);
          setActiveProblem(data.currentProblem || data.problems[0]);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 404 || err?.status === 410 || err?.status === 400) {
          setRoomState("invalid");
          setRoomError(err?.message || "Invalid meeting link or room code.");
        } else {
          setRoomState("valid");
          setToast({ type: "error", message: err?.message || "Unable to load interview session from server." });
        }
      });

    return () => {
      active = false;
    };
  }, [sessionId]);

  useEffect(() => {
    if (!socket) return undefined;

    if (user?.role === "candidate") {
      socket.emit(SOCKET_EVENTS.JOIN_SESSION, {
        sessionId,
        user: { id: user._id || user.id, name: user.name, role: "candidate" },
      });
    }

    const handleChat = (msg) => {
      setChatMessages((prev) => [...prev, msg]);
      if (rightTabRef.current !== "chat") setUnreadChat((c) => c + 1);
    };

    const handleExaminerJoined = (data) => {
      const text = `${data?.name || "Examiner"} joined the interview room.`;
      setChatMessages((prev) => [
        ...prev,
        { id: `sys_${Date.now()}`, sender: "system", text },
      ]);
      setToast({ type: "tip", message: text });
    };

    const handleExaminerLeft = () => {
      setChatMessages((prev) => [
        ...prev,
        { id: `sys_${Date.now()}`, sender: "system", text: "Examiner left the room." },
      ]);
    };

    const handlePushQuestion = ({ question, mode }) => {
      const store = useSessionStore.getState();
      if (question) {
        store.setCurrentQuestion(question);
        setToast({ type: "tip", message: "Examiner updated your prompt." });
        store.addTranscriptEntry({
          id: `exq_${Date.now()}`,
          speaker: "ai",
          agent: "EXAMINER",
          text: question,
          timestamp: formatDurationTimer(store.elapsedSeconds),
        });
      }
      if (mode === "voice" || mode === "coding") {
        setViewMode(mode);
      }
    };

    const handlePushProblem = ({ problem }) => {
      if (!problem) return;
      setProblems((prev) =>
        prev.some((p) => p.id === problem.id) ? prev : [problem, ...prev],
      );
      setActiveProblem(problem);
      setViewMode("coding");
      setToast({ type: "tip", message: `Examiner assigned: ${problem.title}` });
    };

    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, handleChat);
    socket.on(SOCKET_EVENTS.EXAMINER_JOINED, handleExaminerJoined);
    socket.on(SOCKET_EVENTS.EXAMINER_LEFT, handleExaminerLeft);
    socket.on(SOCKET_EVENTS.EXAMINER_PUSH_QUESTION, handlePushQuestion);
    socket.on(SOCKET_EVENTS.EXAMINER_PUSH_PROBLEM, handlePushProblem);

    return () => {
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE, handleChat);
      socket.off(SOCKET_EVENTS.EXAMINER_JOINED, handleExaminerJoined);
      socket.off(SOCKET_EVENTS.EXAMINER_LEFT, handleExaminerLeft);
      socket.off(SOCKET_EVENTS.EXAMINER_PUSH_QUESTION, handlePushQuestion);
      socket.off(SOCKET_EVENTS.EXAMINER_PUSH_PROBLEM, handlePushProblem);
    };
  }, [socket, sessionId, user]);

  const sendChatMessage = useCallback(
    (text) => {
      const msg = {
        id: `msg_${Date.now()}`,
        sender: "candidate",
        senderName: candidateName,
        text,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        sessionId,
      };
      socket?.emit(SOCKET_EVENTS.CHAT_MESSAGE, msg);
      setChatMessages((prev) => [...prev, msg]);
    },
    [socket, sessionId, candidateName],
  );

  const handleCodeChange = useCallback(
    (code) => {
      socket?.emit(SOCKET_EVENTS.CODE_SYNC, { sessionId, code });
    },
    [socket, sessionId],
  );

  const handleLanguageChange = useCallback(
    (language) => {
      socket?.emit(SOCKET_EVENTS.CODE_LANGUAGE_CHANGE, { sessionId, language });
    },
    [socket, sessionId],
  );

  const handleSubmitTextAnswer = () => {
    if (!answer.trim()) return;
    const text = answer.trim();
    const questionText = session.currentQuestion || details?.currentQuestion || "";
    socket?.emit(SOCKET_EVENTS.TRANSCRIPT_FINAL, {
      sessionId,
      currentRound: details?.currentRound || "TECHNICAL",
      question: questionText,
      speaker: "candidate",
      senderName: candidateName,
      text,
    });
    session.addTranscriptEntry({
      id: `local_${Date.now()}`,
      speaker: "candidate",
      agent: "YOU",
      text,
      timestamp: formatDurationTimer(session.elapsedSeconds),
    });
    setAnswer("");
  };

  const handleHint = async () => {
    const res = await session.requestHint();
    if (res?.hint) {
      setHintText(res.hint);
      setToast({ type: "tip", message: "Hint unlocked below the prompt." });
    }
  };

  const handleEndSession = async () => {
    videoCall.disconnectCall();
    await session.endSession();
    router.push(ROUTES.CANDIDATE.RESULTS(sessionId));
  };

  const handleCopyRoomCode = () => {
    navigator.clipboard?.writeText(String(sessionId));
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  };

  const question = session.currentQuestion || details?.currentQuestion;
  const title = details?.roleTitle || session.roleTitle || "Live Coding & Technical Interview";

  if (roomState === "loading") {
    return (
      <main className="min-h-screen bg-dot-grid flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center font-mono text-xs uppercase text-mid">
          Connecting to meeting room...
        </Card>
      </main>
    );
  }

  if (roomState === "invalid") {
    return (
      <InvalidRoomCard
        roomId={sessionId}
        message={roomError}
        backHref={ROUTES.CANDIDATE.DASHBOARD}
        backLabel="Back to Dashboard"
      />
    );
  }

  return (
    <div className="h-screen flex flex-col bg-fog overflow-hidden">
      <header className="h-14 bg-paper border-b-2 border-ink px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="px-2 py-0.5 bg-sky text-white font-bold border-2 border-ink rounded shadow-hard-sm text-xs uppercase shrink-0">
            Test Taker
          </span>
          <span className="font-display text-base uppercase truncate hidden sm:inline">{title}</span>
          <button
            type="button"
            onClick={handleCopyRoomCode}
            className="inline-flex items-center gap-1 px-2 py-0.5 bg-fog border-2 border-ink rounded font-mono text-xs font-bold hover:bg-pop shrink-0"
            title="Copy Room Code for Examiner"
          >
            Room: {String(sessionId).slice(0, 14)}
            {copiedId ? <Check className="w-3 h-3 text-mint" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Chip variant={videoCall.connected ? "success" : "default"}>
            {videoCall.connected ? "MEET LIVE" : "CALL READY"}
          </Chip>

          <div className="font-mono font-bold px-2.5 py-1 bg-pop text-[#111111] border-2 border-ink rounded text-xs">
            {formatDurationTimer(session.elapsedSeconds)}
          </div>

          <div className="hidden md:flex border-2 border-ink rounded overflow-hidden bg-fog">
            <button
              type="button"
              onClick={() => setViewMode("coding")}
              className={`px-2.5 py-1 text-xs font-bold flex items-center gap-1 ${
                viewMode === "coding" ? "bg-sky text-white" : "hover:bg-paper"
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Coding CLI
            </button>
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`px-2.5 py-1 text-xs font-bold border-l-2 border-ink ${
                viewMode === "split" ? "bg-sky text-white" : "hover:bg-paper"
              }`}
            >
              Split
            </button>
            <button
              type="button"
              onClick={() => setViewMode("voice")}
              className={`px-2.5 py-1 text-xs font-bold border-l-2 border-ink flex items-center gap-1 ${
                viewMode === "voice" ? "bg-sky text-white" : "hover:bg-paper"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Q&amp;A
            </button>
          </div>

          <Button size="sm" variant="danger" onClick={handleEndSession}>
            End Test
          </Button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row gap-2.5 p-2.5 min-h-0 overflow-hidden">
        <div className="flex-[3] flex flex-col gap-2 min-w-0 min-h-0">
          {(viewMode === "split" || viewMode === "voice" || hintText) && (
            <Card className="!p-3 shrink-0 bg-paper">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Chip variant="ai">{details?.agent || "Interview Prompt"}</Chip>
                  <span className="text-xs font-mono text-mid">
                    Q{session.questionIndex || 1}/{session.totalQuestions || 8}
                  </span>
                </div>
                <Button size="sm" variant="secondary" onClick={handleHint}>
                  <Lightbulb className="w-3.5 h-3.5" />
                  Hint
                </Button>
              </div>
              <p className="font-bold text-sm mt-2">
                {question || "Solve the active coding challenge or answer the examiner's question."}
              </p>
              {hintText && (
                <p className="mt-2 p-2 bg-pop/40 border-2 border-ink rounded text-xs font-semibold">
                  💡 Hint: {hintText}
                </p>
              )}
            </Card>
          )}

          {viewMode !== "voice" && (
            <div className="flex-1 min-h-0">
              <CodingWorkspace
                problems={problems}
                activeProblem={activeProblem}
                onSelectProblem={(p) => setActiveProblem(p)}
                onRunCode={session.runCode}
                onSubmitCode={session.submitCode}
                runningCode={session.runningCode}
                submittingCode={session.submittingCode}
                testResults={session.testResults}
                initialCode={initialCode}
                initialLanguage={initialLanguage}
                onCodeChange={handleCodeChange}
                onLanguageChange={handleLanguageChange}
              />
            </div>
          )}

          {viewMode !== "coding" && (
            <Card className={`!p-3 flex flex-col gap-2 ${viewMode === "voice" ? "flex-1" : "h-36 shrink-0"}`}>
              <textarea
                className="flex-1 w-full p-2.5 bg-fog border-2 border-ink rounded text-sm resize-none"
                placeholder="Write your explanation or verbal response here (or enable CC Live Captions in Meet)..."
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-mid font-semibold">
                  Sent directly to Examiner &amp; Transcript
                </span>
                <Button size="sm" onClick={handleSubmitTextAnswer} disabled={!answer.trim()}>
                  <Send className="w-3.5 h-3.5" />
                  Submit Answer
                </Button>
              </div>
            </Card>
          )}
        </div>

        <div className="flex-[2] flex flex-col gap-2.5 min-w-0 min-h-0">
          <div className="h-[290px] lg:h-[310px] shrink-0">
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
              currentUser="candidate"
              userName={candidateName}
            />
          </div>

          <div className="flex-1 flex flex-col border-2 border-ink rounded-lg overflow-hidden bg-paper min-h-0">
            <div className="px-3 py-1.5 bg-fog border-b-2 border-ink shrink-0">
              <Tabs
                tabs={[
                  { id: "chat", label: `Meet Chat${unreadChat > 0 ? ` (${unreadChat})` : ""}` },
                  { id: "transcript", label: `Transcript (${session.transcript.length})` },
                ]}
                activeTab={rightTab}
                onChange={(tab) => {
                  setRightTab(tab);
                  if (tab === "chat") setUnreadChat(0);
                }}
              />
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {rightTab === "chat" ? (
                <ChatPanel
                  messages={chatMessages}
                  onSend={sendChatMessage}
                  currentUser="candidate"
                />
              ) : (
                <div className="h-full overflow-y-auto p-3 space-y-2">
                  {session.transcript.length > 0 ? (
                    session.transcript.map((item, idx) => (
                      <div key={item.id || idx} className="p-2.5 border-2 border-ink rounded bg-fog text-sm">
                        <div className="flex items-center justify-between mb-1">
                          <Chip variant={item.speaker === "ai" ? "ai" : "default"}>
                            {item.speaker === "ai" ? item.agent || "AI" : item.agent || "YOU"}
                          </Chip>
                          <span className="font-mono text-[11px] text-mid">{item.timestamp}</span>
                        </div>
                        <p className="text-sm">{item.text}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-mid text-sm text-center py-4">
                      Turn on CC Live Captions or submit Q&amp;A responses to build the transcript.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Toast type={toast?.type} message={toast?.message} onClose={() => setToast(null)} />
    </div>
  );
}
