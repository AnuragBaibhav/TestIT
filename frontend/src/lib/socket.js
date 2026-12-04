import { io } from "socket.io-client";
import { getAccessToken } from "./auth";

export const SOCKET_EVENTS = {
  JOIN_SESSION: "session:join",
  LEAVE_SESSION: "session:leave",
  TRANSCRIPT_PARTIAL: "stt:partial",
  TRANSCRIPT_FINAL: "stt:final",
  AGENT_QUESTION: "agent:question",
  AGENT_SPEAKING: "agent:speaking",
  MODE_CHANGE: "session:mode_change",
  INTEGRITY_EVENT: "session:integrity_event",
  CODE_RESULT: "sandbox:result",
  CODE_SYNC: "code:sync",
  CODE_LANGUAGE_CHANGE: "code:language_change",
  CODE_OUTPUT: "code:output",
  CHAT_MESSAGE: "chat:message",
  EXAMINER_JOINED: "examiner:joined",
  EXAMINER_LEFT: "examiner:left",
  EXAMINER_NOTE: "examiner:note",
  EXAMINER_RATING: "examiner:rating",
  EXAMINER_PUSH_QUESTION: "examiner:push_question",
  EXAMINER_PUSH_PROBLEM: "examiner:push_problem",
  SESSION_ENDED: "session:ended",
  // WebRTC & Google Meet signaling
  CALL_JOIN: "call:join",
  CALL_LEAVE: "call:leave",
  CALL_PEERS: "call:peers",
  CALL_PEER_JOINED: "call:peer_joined",
  CALL_PEER_LEFT: "call:peer_left",
  CALL_MEDIA_STATE: "call:media_state",
  CALL_REACTION: "call:reaction",
  WEBRTC_OFFER: "webrtc:offer",
  WEBRTC_ANSWER: "webrtc:answer",
  WEBRTC_ICE_CANDIDATE: "webrtc:ice_candidate",
  SCREEN_SHARE_STARTED: "media:screen_share_started",
  SCREEN_SHARE_STOPPED: "media:screen_share_stopped",
};

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(
      process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000",
      {
        autoConnect: false,
        withCredentials: true,
        reconnectionAttempts: 12,
        reconnectionDelay: 1000,
        auth: (callback) => callback({ token: getAccessToken() }),
      },
    );
  }
  return socketInstance;
}
