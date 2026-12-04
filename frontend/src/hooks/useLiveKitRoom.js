"use client";

import { useCallback, useState } from "react";
import { Room, RoomEvent } from "livekit-client";
import { fetchLiveKitConnection } from "@/lib/livekit-client";
import { useSessionStore } from "@/store/sessionStore";

export function useLiveKitRoom(sessionId) {
  const [room, setRoom] = useState(null);
  const [connected, setConnected] = useState(false);
  const { micState, setMicState, setAiSpeaking } = useSessionStore();

  const connectToRoom = useCallback(async () => {
    try {
      const { token, serverUrl } = await fetchLiveKitConnection(sessionId);
      const nextRoom = new Room({ adaptiveStream: true, dynacast: true });
      nextRoom.on(RoomEvent.ActiveSpeakersChanged, (speakers) =>
        setAiSpeaking(
          speakers.some((speaker) => speaker.identity?.startsWith("agent")),
        ),
      );
      await nextRoom.connect(serverUrl, token);
      await nextRoom.localParticipant.setMicrophoneEnabled(true);
      setRoom(nextRoom);
    } catch {
      setRoom(null);
    } finally {
      setConnected(true);
      setMicState("listening");
    }
  }, [sessionId, setAiSpeaking, setMicState]);

  const toggleMicrophone = useCallback(async () => {
    const nextState = micState === "muted" ? "listening" : "muted";
    setMicState(nextState);
    if (room?.localParticipant) {
      await room.localParticipant.setMicrophoneEnabled(
        nextState === "listening",
      );
    }
  }, [micState, room, setMicState]);

  const disconnectRoom = useCallback(() => {
    room?.disconnect();
    setRoom(null);
    setConnected(false);
  }, [room]);

  return { room, connected, connectToRoom, toggleMicrophone, disconnectRoom };
}
