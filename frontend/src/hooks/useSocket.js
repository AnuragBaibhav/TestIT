"use client";

import { useEffect, useState } from "react";
import { getSocket, SOCKET_EVENTS } from "@/lib/socket";
import { useSessionStore } from "@/store/sessionStore";

export function useSocket(sessionId) {
  const [socket, setSocket] = useState(null);
  const {
    setCurrentQuestion,
    setAiSpeaking,
    addTranscriptEntry,
    setMode,
    setTestResults,
    setCodeOutput,
  } = useSessionStore();

  useEffect(() => {
    if (!sessionId) return undefined;
    const sock = getSocket();
    if (!sock.connected) sock.connect();
    setSocket(sock);

    sock.emit(SOCKET_EVENTS.JOIN_SESSION, { sessionId });

    const onAgentQuestion = (payload) => {
      if (payload?.question) setCurrentQuestion(payload.question);
      if (payload?.entry) addTranscriptEntry(payload.entry);
    };
    const onAgentSpeaking = ({ speaking }) => setAiSpeaking(Boolean(speaking));
    const onTranscriptFinal = (entry) => addTranscriptEntry(entry);
    const onModeChange = ({ mode }) => {
      if (mode === "coding" || mode === "voice") setMode(mode);
    };
    const onCodeResult = ({ results }) => {
      if (Array.isArray(results)) setTestResults(results);
    };
    const onCodeOutput = ({ output }) => {
      if (output) setCodeOutput(output);
    };

    sock.on(SOCKET_EVENTS.AGENT_QUESTION, onAgentQuestion);
    sock.on(SOCKET_EVENTS.AGENT_SPEAKING, onAgentSpeaking);
    sock.on(SOCKET_EVENTS.TRANSCRIPT_FINAL, onTranscriptFinal);
    sock.on(SOCKET_EVENTS.MODE_CHANGE, onModeChange);
    sock.on(SOCKET_EVENTS.CODE_RESULT, onCodeResult);
    sock.on(SOCKET_EVENTS.CODE_OUTPUT, onCodeOutput);

    return () => {
      sock.emit(SOCKET_EVENTS.LEAVE_SESSION, { sessionId });
      sock.off(SOCKET_EVENTS.AGENT_QUESTION, onAgentQuestion);
      sock.off(SOCKET_EVENTS.AGENT_SPEAKING, onAgentSpeaking);
      sock.off(SOCKET_EVENTS.TRANSCRIPT_FINAL, onTranscriptFinal);
      sock.off(SOCKET_EVENTS.MODE_CHANGE, onModeChange);
      sock.off(SOCKET_EVENTS.CODE_RESULT, onCodeResult);
      sock.off(SOCKET_EVENTS.CODE_OUTPUT, onCodeOutput);
    };
  }, [
    sessionId,
    setCurrentQuestion,
    setAiSpeaking,
    addTranscriptEntry,
    setMode,
    setTestResults,
    setCodeOutput,
  ]);

  return socket;
}
