"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Room, RoomEvent, Track } from "livekit-client";
import { api } from "@/lib/api";
import { ENDPOINTS } from "@/constants/routes";
import { getSocket, SOCKET_EVENTS } from "@/lib/socket";
import { isDemoMode } from "@/lib/demo-data";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

function parseParticipantMeta(participant) {
  try {
    return JSON.parse(participant.metadata || "{}");
  } catch {
    return {};
  }
}

export function useVideoCall({ sessionId, userName = "Participant", userRole = "candidate" } = {}) {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [transportMode, setTransportMode] = useState("idle"); // idle | livekit | webrtc
  const [mediaError, setMediaError] = useState("");
  const [localStream, setLocalStream] = useState(null);
  const [screenStream, setScreenStream] = useState(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [liveCaption, setLiveCaption] = useState("");
  const [reactions, setReactions] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [devices, setDevices] = useState({ audioInputs: [], videoInputs: [] });
  const [selectedAudioId, setSelectedAudioId] = useState("");
  const [selectedVideoId, setSelectedVideoId] = useState("");

  const lkRoomRef = useRef(null);
  const lkAudioElsRef = useRef(new Map()); // trackSid -> HTMLAudioElement
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peersRef = useRef(new Map());
  const participantsMetaRef = useRef(new Map());
  const connectedRef = useRef(false);
  const recognitionRef = useRef(null);
  const micEnabledRef = useRef(true);
  const cameraEnabledRef = useRef(true);
  const handRaisedRef = useRef(false);

  const refreshDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices({
        audioInputs: list.filter((d) => d.kind === "audioinput"),
        videoInputs: list.filter((d) => d.kind === "videoinput"),
      });
    } catch {
      // ignore enumeration errors
    }
  }, []);

  const updateParticipant = useCallback((id, updater) => {
    setParticipants((prev) => {
      const idx = prev.findIndex((p) => p.socketId === id);
      if (idx === -1) {
        const base = participantsMetaRef.current.get(id) || { socketId: id, name: "Participant", role: "candidate" };
        const nextItem = typeof updater === "function" ? updater(base) : { ...base, ...updater };
        participantsMetaRef.current.set(id, nextItem);
        return [...prev, nextItem];
      }
      const updated = typeof updater === "function" ? updater(prev[idx]) : { ...prev[idx], ...updater };
      participantsMetaRef.current.set(id, updated);
      const copy = [...prev];
      copy[idx] = updated;
      return copy;
    });
  }, []);

  const removeParticipant = useCallback((id) => {
    const entry = peersRef.current.get(id);
    if (entry?.pc) {
      try {
        entry.pc.close();
      } catch {
        // ignore
      }
    }
    peersRef.current.delete(id);
    participantsMetaRef.current.delete(id);
    setParticipants((prev) => prev.filter((p) => p.socketId !== id));
  }, []);

  // --- LiveKit Synchronization Helper ---
  const syncLiveKitParticipants = useCallback((room) => {
    if (!room) return;
    const remoteList = [];

    room.remoteParticipants.forEach((p) => {
      const meta = parseParticipantMeta(p);
      let camStream = null;
      let scrStream = null;
      let camOn = false;
      let micOn = false;
      let scrOn = false;

      p.trackPublications.forEach((pub) => {
        if (pub.source === Track.Source.Camera) {
          camOn = !pub.isMuted && Boolean(pub.track);
          if (pub.track?.mediaStreamTrack) {
            camStream = new MediaStream([pub.track.mediaStreamTrack]);
          }
        } else if (pub.source === Track.Source.Microphone) {
          micOn = !pub.isMuted && Boolean(pub.track);
        } else if (pub.source === Track.Source.ScreenShare) {
          scrOn = !pub.isMuted && Boolean(pub.track);
          if (pub.track?.mediaStreamTrack) {
            scrStream = new MediaStream([pub.track.mediaStreamTrack]);
          }
        }
      });

      const prev = participantsMetaRef.current.get(p.identity) || {};
      const item = {
        socketId: p.identity,
        identity: p.identity,
        name: p.name || meta.name || p.identity,
        role: meta.role || (p.identity?.startsWith("recruiter") || p.identity?.startsWith("examiner") ? "examiner" : "candidate"),
        micEnabled: micOn,
        cameraEnabled: camOn,
        screenSharing: scrOn,
        handRaised: Boolean(prev.handRaised),
        speaking: p.isSpeaking,
        stream: camStream,
        screenStream: scrStream,
      };
      participantsMetaRef.current.set(p.identity, item);
      remoteList.push(item);
    });

    setParticipants(remoteList);

    // Refresh local camera & screen preview streams from LiveKit localParticipant
    const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
    if (camPub?.track?.mediaStreamTrack) {
      setLocalStream(new MediaStream([camPub.track.mediaStreamTrack]));
      setCameraEnabled(!camPub.isMuted);
      cameraEnabledRef.current = !camPub.isMuted;
    } else {
      setLocalStream(null);
      setCameraEnabled(false);
      cameraEnabledRef.current = false;
    }

    const micPub = room.localParticipant.getTrackPublication(Track.Source.Microphone);
    const isMicOn = Boolean(micPub && !micPub.isMuted);
    setMicEnabled(isMicOn);
    micEnabledRef.current = isMicOn;

    const scrPub = room.localParticipant.getTrackPublication(Track.Source.ScreenShare);
    if (scrPub?.track?.mediaStreamTrack) {
      setScreenStream(new MediaStream([scrPub.track.mediaStreamTrack]));
      setScreenSharing(true);
    } else {
      setScreenStream(null);
      setScreenSharing(false);
    }
  }, []);

  const connectViaLiveKit = useCallback(async () => {
    if (isDemoMode() || !sessionId) return false;
    try {
      const endpoint =
        userRole === "examiner" || userRole === "recruiter"
          ? ENDPOINTS.RECRUITER.SESSION_LIVEKIT(sessionId)
          : ENDPOINTS.SESSIONS.LIVEKIT_TOKEN(sessionId);

      const data = await api.post(endpoint, {}, { timeout: 6000 });
      const token = data?.token;
      const serverUrl = data?.serverUrl || process.env.NEXT_PUBLIC_LIVEKIT_URL;
      if (!token || !serverUrl || serverUrl.includes("your-project.livekit.cloud")) {
        return false;
      }

      const room = new Room({ adaptiveStream: true, dynacast: true });
      lkRoomRef.current = room;

      const onUpdate = () => syncLiveKitParticipants(room);

      room.on(RoomEvent.ParticipantConnected, onUpdate);
      room.on(RoomEvent.ParticipantDisconnected, (p) => {
        participantsMetaRef.current.delete(p.identity);
        onUpdate();
      });
      room.on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === Track.Kind.Audio) {
          const el = track.attach();
          el.autoplay = true;
          el.style.display = "none";
          document.body.appendChild(el);
          lkAudioElsRef.current.set(track.sid, el);
        }
        onUpdate();
      });
      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        if (track.kind === Track.Kind.Audio) {
          track.detach().forEach((el) => el.remove());
          lkAudioElsRef.current.delete(track.sid);
        }
        onUpdate();
      });
      room.on(RoomEvent.TrackMuted, onUpdate);
      room.on(RoomEvent.TrackUnmuted, onUpdate);
      room.on(RoomEvent.LocalTrackPublished, onUpdate);
      room.on(RoomEvent.LocalTrackUnpublished, onUpdate);
      room.on(RoomEvent.ActiveSpeakersChanged, onUpdate);
      room.on(RoomEvent.DataReceived, (payload, participant) => {
        try {
          const msg = JSON.parse(new TextDecoder().decode(payload));
          if (msg.type === "handRaised" && participant) {
            updateParticipant(participant.identity, { handRaised: Boolean(msg.value) });
          }
        } catch {
          // ignore
        }
      });
      room.on(RoomEvent.Disconnected, () => {
        lkAudioElsRef.current.forEach((el) => el.remove());
        lkAudioElsRef.current.clear();
        connectedRef.current = false;
        setConnected(false);
        setTransportMode("idle");
        setParticipants([]);
      });

      await room.connect(serverUrl, token);

      // Publish camera & mic with clean graceful fallback
      try {
        await room.localParticipant.setCameraEnabled(true);
      } catch {
        setMediaError("Camera unavailable — microphone/view mode active.");
      }
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
      } catch {
        setMediaError((prev) => prev || "Microphone permission denied — listen-only mode.");
      }

      await refreshDevices();
      syncLiveKitParticipants(room);
      connectedRef.current = true;
      setConnected(true);
      setTransportMode("livekit");
      return true;
    } catch {
      if (lkRoomRef.current) {
        try {
          lkRoomRef.current.disconnect();
        } catch {
          // ignore
        }
        lkRoomRef.current = null;
      }
      return false;
    }
  }, [sessionId, userRole, refreshDevices, syncLiveKitParticipants, updateParticipant]);

  // --- WebRTC P2P Fallback (Used for Demo Mode or if LiveKit server unavailable) ---
  const addLocalTracksToPc = useCallback((pc, entry) => {
    const existingTrackIds = new Set(pc.getSenders().map((s) => s.track?.id).filter(Boolean));
    let hasAudio = false;
    let hasVideo = false;

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        if (track.kind === "audio") hasAudio = true;
        if (track.kind === "video") hasVideo = true;
        if (!existingTrackIds.has(track.id)) {
          pc.addTrack(track, localStreamRef.current);
        }
      }
    }

    if (screenStreamRef.current) {
      for (const track of screenStreamRef.current.getTracks()) {
        if (!existingTrackIds.has(track.id)) {
          const sender = pc.addTrack(track, screenStreamRef.current);
          entry.screenSenders.push(sender);
        }
      }
    }

    const transceivers = pc.getTransceivers();
    if (!hasAudio && !transceivers.some((t) => t.receiver?.track?.kind === "audio")) {
      try {
        pc.addTransceiver("audio", { direction: "recvonly" });
      } catch {
        // ignore
      }
    }
    if (!hasVideo && !transceivers.some((t) => t.receiver?.track?.kind === "video")) {
      try {
        pc.addTransceiver("video", { direction: "recvonly" });
      } catch {
        // ignore
      }
    }
  }, []);

  const createPeerConnection = useCallback((targetSocketId) => {
    const existing = peersRef.current.get(targetSocketId);
    if (existing) return existing;

    const pc = new RTCPeerConnection(ICE_SERVERS);
    const entry = { pc, pendingCandidates: [], screenSenders: [] };
    peersRef.current.set(targetSocketId, entry);

    const sock = getSocket();

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sock.emit(SOCKET_EVENTS.WEBRTC_ICE_CANDIDATE, {
          sessionId,
          to: targetSocketId,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      const incomingStream = event.streams?.[0] || new MediaStream([event.track]);
      const meta = participantsMetaRef.current.get(targetSocketId) || {};

      const isScreen =
        (meta.screenStreamId && incomingStream.id === meta.screenStreamId) ||
        (meta.screenSharing && meta.stream && meta.stream.id !== incomingStream.id);

      if (isScreen) {
        updateParticipant(targetSocketId, (curr) => ({
          ...curr,
          screenStream: incomingStream,
          screenSharing: true,
        }));
        event.track.onended = () => {
          updateParticipant(targetSocketId, (curr) => ({
            ...curr,
            screenStream: null,
          }));
        };
      } else {
        updateParticipant(targetSocketId, (curr) => {
          if (curr.stream && curr.stream.id !== incomingStream.id && curr.screenSharing) {
            return { ...curr, screenStream: incomingStream };
          }
          return { ...curr, stream: incomingStream };
        });
      }
    };

    addLocalTracksToPc(pc, entry);
    return entry;
  }, [sessionId, addLocalTracksToPc, updateParticipant]);

  const sendOfferToPeer = useCallback(async (targetSocketId) => {
    const entry = createPeerConnection(targetSocketId);
    try {
      const offer = await entry.pc.createOffer();
      await entry.pc.setLocalDescription(offer);
      getSocket().emit(SOCKET_EVENTS.WEBRTC_OFFER, {
        sessionId,
        to: targetSocketId,
        offer: entry.pc.localDescription,
      });
    } catch (err) {
      console.error("Failed to create WebRTC offer:", err);
    }
  }, [createPeerConnection, sessionId]);

  const startLocalMedia = useCallback(async (audioId = selectedAudioId, videoId = selectedVideoId) => {
    setMediaError("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMediaError("Media devices are not supported in this browser.");
      setCameraEnabled(false);
      setMicEnabled(false);
      cameraEnabledRef.current = false;
      micEnabledRef.current = false;
      return null;
    }

    const videoConstraint = videoId ? { deviceId: { exact: videoId } } : true;
    const audioConstraint = audioId ? { deviceId: { exact: audioId } } : true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraint,
        audio: audioConstraint,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      setCameraEnabled(true);
      setMicEnabled(true);
      cameraEnabledRef.current = true;
      micEnabledRef.current = true;
      await refreshDevices();
      return stream;
    } catch {
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: audioConstraint,
        });
        localStreamRef.current = audioStream;
        setLocalStream(audioStream);
        setCameraEnabled(false);
        setMicEnabled(true);
        cameraEnabledRef.current = false;
        micEnabledRef.current = true;
        setMediaError("Camera unavailable — joined with microphone only.");
        await refreshDevices();
        return audioStream;
      } catch {
        setCameraEnabled(false);
        setMicEnabled(false);
        cameraEnabledRef.current = false;
        micEnabledRef.current = false;
        setMediaError("Camera/mic permission denied or unavailable — joined in view-only mode.");
        return null;
      }
    }
  }, [selectedAudioId, selectedVideoId, refreshDevices]);

  const connectCall = useCallback(async () => {
    if (connectedRef.current || connecting) return;
    setConnecting(true);
    setMediaError("");
    try {
      const lkOk = await connectViaLiveKit();
      if (lkOk) return;

      // WebRTC P2P fallback
      const stream = localStreamRef.current || (await startLocalMedia());
      const sock = getSocket();
      if (!sock.connected) sock.connect();

      connectedRef.current = true;
      setConnected(true);
      setTransportMode("webrtc");

      sock.emit(SOCKET_EVENTS.CALL_JOIN, {
        sessionId,
        user: {
          name: userName,
          role: userRole,
          micEnabled: Boolean(stream?.getAudioTracks().length) && micEnabledRef.current,
          cameraEnabled: Boolean(stream?.getVideoTracks().length) && cameraEnabledRef.current,
          screenSharing: Boolean(screenStreamRef.current),
          screenStreamId: screenStreamRef.current?.id || null,
        },
      });
    } finally {
      setConnecting(false);
    }
  }, [connecting, connectViaLiveKit, sessionId, startLocalMedia, userName, userRole]);

  const stopLocalMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
      setScreenSharing(false);
    }
  }, []);

  const disconnectCall = useCallback(() => {
    if (lkRoomRef.current) {
      try {
        lkRoomRef.current.disconnect();
      } catch {
        // ignore
      }
      lkRoomRef.current = null;
    }
    lkAudioElsRef.current.forEach((el) => el.remove());
    lkAudioElsRef.current.clear();

    const sock = getSocket();
    if (sessionId && connectedRef.current && transportMode === "webrtc") {
      sock.emit(SOCKET_EVENTS.CALL_LEAVE, { sessionId });
    }
    connectedRef.current = false;
    setConnected(false);
    setTransportMode("idle");

    for (const [socketId] of peersRef.current) {
      removeParticipant(socketId);
    }
    peersRef.current.clear();
    participantsMetaRef.current.clear();
    setParticipants([]);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      setCaptionsEnabled(false);
    }
    stopLocalMedia();
  }, [sessionId, transportMode, removeParticipant, stopLocalMedia]);

  const emitMediaState = useCallback((partial) => {
    if (!connectedRef.current || !sessionId) return;
    getSocket().emit(SOCKET_EVENTS.CALL_MEDIA_STATE, { sessionId, ...partial });
  }, [sessionId]);

  const toggleMic = useCallback(async () => {
    if (lkRoomRef.current) {
      const next = !micEnabledRef.current;
      try {
        await lkRoomRef.current.localParticipant.setMicrophoneEnabled(next);
        micEnabledRef.current = next;
        setMicEnabled(next);
        syncLiveKitParticipants(lkRoomRef.current);
      } catch {
        setMediaError("Microphone is unavailable.");
      }
      return;
    }

    const stream = localStreamRef.current;
    if (stream) {
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        micEnabledRef.current = audioTrack.enabled;
        setMicEnabled(audioTrack.enabled);
        emitMediaState({ micEnabled: audioTrack.enabled });
        return;
      }
    }
    const next = !micEnabledRef.current;
    micEnabledRef.current = next;
    setMicEnabled(next);
    emitMediaState({ micEnabled: next });
  }, [emitMediaState, syncLiveKitParticipants]);

  const toggleCamera = useCallback(async () => {
    if (lkRoomRef.current) {
      const next = !cameraEnabledRef.current;
      try {
        await lkRoomRef.current.localParticipant.setCameraEnabled(next);
        cameraEnabledRef.current = next;
        setCameraEnabled(next);
        syncLiveKitParticipants(lkRoomRef.current);
      } catch {
        setMediaError("Camera is unavailable.");
      }
      return;
    }

    const stream = localStreamRef.current;
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        cameraEnabledRef.current = videoTrack.enabled;
        setCameraEnabled(videoTrack.enabled);
        emitMediaState({ cameraEnabled: videoTrack.enabled });
        return;
      }
    }
    const next = !cameraEnabledRef.current;
    cameraEnabledRef.current = next;
    setCameraEnabled(next);
    emitMediaState({ cameraEnabled: next });
  }, [emitMediaState, syncLiveKitParticipants]);

  const stopScreenShareInternal = useCallback(async () => {
    const stream = screenStreamRef.current;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setScreenStream(null);
    setScreenSharing(false);

    for (const [socketId, entry] of peersRef.current) {
      for (const sender of entry.screenSenders) {
        try {
          entry.pc.removeTrack(sender);
        } catch {
          // ignore
        }
      }
      entry.screenSenders = [];
      if (connectedRef.current) {
        await sendOfferToPeer(socketId);
      }
    }

    if (connectedRef.current && sessionId) {
      const sock = getSocket();
      sock.emit(SOCKET_EVENTS.CALL_MEDIA_STATE, {
        sessionId,
        screenSharing: false,
        screenStreamId: null,
      });
      sock.emit(SOCKET_EVENTS.SCREEN_SHARE_STOPPED, { sessionId });
    }
  }, [sessionId, sendOfferToPeer]);

  const toggleScreenShare = useCallback(async () => {
    if (lkRoomRef.current) {
      const next = !screenSharing;
      try {
        await lkRoomRef.current.localParticipant.setScreenShareEnabled(next, { audio: true });
        syncLiveKitParticipants(lkRoomRef.current);
      } catch {
        if (next) setMediaError("Screen share was cancelled or blocked.");
      }
      return null;
    }

    if (screenSharing) {
      await stopScreenShareInternal();
      return null;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setMediaError("Screen sharing is not supported in this browser.");
      return null;
    }

    let stream = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" },
        audio: true,
      });
    } catch {
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: "always" },
          audio: false,
        });
      } catch {
        return null;
      }
    }

    screenStreamRef.current = stream;
    setScreenStream(stream);
    setScreenSharing(true);

    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.onended = () => {
        stopScreenShareInternal();
      };
    }

    if (connectedRef.current && sessionId) {
      const sock = getSocket();
      sock.emit(SOCKET_EVENTS.CALL_MEDIA_STATE, {
        sessionId,
        screenSharing: true,
        screenStreamId: stream.id,
      });
      sock.emit(SOCKET_EVENTS.SCREEN_SHARE_STARTED, {
        sessionId,
        streamId: stream.id,
        senderName: userName,
      });

      for (const [socketId, entry] of peersRef.current) {
        for (const track of stream.getTracks()) {
          const sender = entry.pc.addTrack(track, stream);
          entry.screenSenders.push(sender);
        }
        await sendOfferToPeer(socketId);
      }
    }

    return stream;
  }, [screenSharing, sessionId, userName, sendOfferToPeer, stopScreenShareInternal, syncLiveKitParticipants]);

  const toggleHandRaise = useCallback(() => {
    const next = !handRaisedRef.current;
    handRaisedRef.current = next;
    setHandRaised(next);
    if (lkRoomRef.current) {
      try {
        const bytes = new TextEncoder().encode(JSON.stringify({ type: "handRaised", value: next }));
        lkRoomRef.current.localParticipant.publishData(bytes, { reliable: true });
      } catch {
        // ignore
      }
    }
    emitMediaState({ handRaised: next });
  }, [emitMediaState]);

  const pushReaction = useCallback((reaction) => {
    setReactions((prev) => [...prev.slice(-12), reaction]);
    setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== reaction.id));
    }, 3000);
  }, []);

  const sendReaction = useCallback((emoji) => {
    const reaction = {
      id: `react_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      emoji,
      senderName: userName,
      role: userRole,
    };
    pushReaction(reaction);
    if (sessionId) {
      getSocket().emit(SOCKET_EVENTS.CALL_REACTION, { sessionId, ...reaction });
    }
  }, [sessionId, userName, userRole, pushReaction]);

  const switchAudioDevice = useCallback(async (deviceId) => {
    setSelectedAudioId(deviceId);
    if (lkRoomRef.current) {
      try {
        await lkRoomRef.current.switchActiveDevice("audioinput", deviceId);
      } catch {
        setMediaError("Could not switch microphone.");
      }
      return;
    }

    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: deviceId } },
      });
      const newTrack = newStream.getAudioTracks()[0];
      if (!newTrack) return;
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((t) => {
          t.stop();
          localStreamRef.current.removeTrack(t);
        });
        localStreamRef.current.addTrack(newTrack);
      }
      newTrack.enabled = micEnabledRef.current;
      for (const [, entry] of peersRef.current) {
        const sender = entry.pc.getSenders().find((s) => s.track?.kind === "audio");
        if (sender) await sender.replaceTrack(newTrack);
      }
    } catch {
      setMediaError("Could not switch microphone.");
    }
  }, []);

  const switchVideoDevice = useCallback(async (deviceId) => {
    setSelectedVideoId(deviceId);
    if (lkRoomRef.current) {
      try {
        await lkRoomRef.current.switchActiveDevice("videoinput", deviceId);
        syncLiveKitParticipants(lkRoomRef.current);
      } catch {
        setMediaError("Could not switch camera.");
      }
      return;
    }

    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId } },
      });
      const newTrack = newStream.getVideoTracks()[0];
      if (!newTrack) return;
      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach((t) => {
          t.stop();
          localStreamRef.current.removeTrack(t);
        });
        localStreamRef.current.addTrack(newTrack);
        setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
      }
      newTrack.enabled = cameraEnabledRef.current;
      for (const [, entry] of peersRef.current) {
        const sender = entry.pc.getSenders().find(
          (s) => s.track?.kind === "video" && !entry.screenSenders.includes(s),
        );
        if (sender) await sender.replaceTrack(newTrack);
      }
    } catch {
      setMediaError("Could not switch camera.");
    }
  }, [syncLiveKitParticipants]);

  const toggleCaptions = useCallback(() => {
    if (captionsEnabled) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
      setCaptionsEnabled(false);
      setLiveCaption("");
      return;
    }

    const SpeechRecognition =
      typeof window !== "undefined" &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRecognition) {
      setMediaError("Live browser captions require Chrome/Edge SpeechRecognition support.");
      setCaptionsEnabled(true);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalChunk += text + " ";
        } else {
          interim += text;
        }
      }
      if (interim) setLiveCaption(`${userName}: ${interim}`);
      if (finalChunk.trim() && sessionId) {
        setLiveCaption(`${userName}: ${finalChunk.trim()}`);
        getSocket().emit(SOCKET_EVENTS.TRANSCRIPT_FINAL, {
          sessionId,
          currentRound: "CAPTION_ONLY",
          speaker: userRole === "examiner" || userRole === "recruiter" ? "examiner" : "candidate",
          senderName: userName,
          text: finalChunk.trim(),
        });
      }
    };

    recognition.onerror = () => {};
    recognition.onend = () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch {
          // ignore
        }
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setCaptionsEnabled(true);
    } catch {
      setCaptionsEnabled(false);
    }
  }, [captionsEnabled, sessionId, userName, userRole]);

  // Socket signaling listeners (WebRTC P2P + reactions + captions)
  useEffect(() => {
    if (!sessionId) return undefined;
    const sock = getSocket();

    const handlePeers = async ({ peers }) => {
      if (!Array.isArray(peers) || lkRoomRef.current) return;
      for (const peer of peers) {
        participantsMetaRef.current.set(peer.socketId, peer);
        updateParticipant(peer.socketId, peer);
        await sendOfferToPeer(peer.socketId);
      }
    };

    const handlePeerJoined = ({ peer }) => {
      if (!peer?.socketId || lkRoomRef.current) return;
      participantsMetaRef.current.set(peer.socketId, peer);
      updateParticipant(peer.socketId, peer);
    };

    const handlePeerLeft = ({ socketId }) => {
      if (socketId && !lkRoomRef.current) removeParticipant(socketId);
    };

    const handleOffer = async ({ from, offer }) => {
      if (!from || !offer || lkRoomRef.current) return;
      const entry = createPeerConnection(from);
      const { pc } = entry;
      try {
        if (pc.signalingState !== "stable") {
          await Promise.all([
            pc.setLocalDescription({ type: "rollback" }),
            pc.setRemoteDescription(new RTCSessionDescription(offer)),
          ]);
        } else {
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
        }

        while (entry.pendingCandidates.length > 0) {
          const cand = entry.pendingCandidates.shift();
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        }

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        sock.emit(SOCKET_EVENTS.WEBRTC_ANSWER, {
          sessionId,
          to: from,
          answer: pc.localDescription,
        });
      } catch (err) {
        console.error("Failed handling WebRTC offer:", err);
      }
    };

    const handleAnswer = async ({ from, answer }) => {
      const entry = peersRef.current.get(from);
      if (!entry || !answer || lkRoomRef.current) return;
      try {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(answer));
        while (entry.pendingCandidates.length > 0) {
          const cand = entry.pendingCandidates.shift();
          await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
        }
      } catch (err) {
        console.error("Failed handling WebRTC answer:", err);
      }
    };

    const handleIce = async ({ from, candidate }) => {
      const entry = peersRef.current.get(from);
      if (!entry || !candidate || lkRoomRef.current) return;
      try {
        if (entry.pc.remoteDescription) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(candidate));
        } else {
          entry.pendingCandidates.push(candidate);
        }
      } catch {
        // ignore stale ICE
      }
    };

    const handleMediaState = ({ socketId, ...state }) => {
      if (!socketId || lkRoomRef.current) return;
      updateParticipant(socketId, (curr) => ({
        ...curr,
        ...(state.micEnabled !== undefined ? { micEnabled: state.micEnabled } : {}),
        ...(state.cameraEnabled !== undefined ? { cameraEnabled: state.cameraEnabled } : {}),
        ...(state.screenSharing !== undefined ? { screenSharing: state.screenSharing } : {}),
        ...(state.screenStreamId !== undefined ? { screenStreamId: state.screenStreamId } : {}),
        ...(state.handRaised !== undefined ? { handRaised: state.handRaised } : {}),
        ...(state.screenSharing === false ? { screenStream: null } : {}),
      }));
    };

    const handleScreenStarted = ({ socketId, streamId }) => {
      if (!socketId || lkRoomRef.current) return;
      updateParticipant(socketId, (curr) => ({
        ...curr,
        screenSharing: true,
        screenStreamId: streamId || curr.screenStreamId,
      }));
    };

    const handleScreenStopped = ({ socketId }) => {
      if (!socketId || lkRoomRef.current) return;
      updateParticipant(socketId, (curr) => ({
        ...curr,
        screenSharing: false,
        screenStreamId: null,
        screenStream: null,
      }));
    };

    const handleReaction = (reaction) => {
      if (reaction?.emoji) pushReaction(reaction);
    };

    const handleCaptionEcho = (entry) => {
      if (entry?.text) {
        setLiveCaption(`${entry.agent || entry.speaker}: ${entry.text}`);
      }
    };

    sock.on(SOCKET_EVENTS.CALL_PEERS, handlePeers);
    sock.on(SOCKET_EVENTS.CALL_PEER_JOINED, handlePeerJoined);
    sock.on(SOCKET_EVENTS.CALL_PEER_LEFT, handlePeerLeft);
    sock.on(SOCKET_EVENTS.WEBRTC_OFFER, handleOffer);
    sock.on(SOCKET_EVENTS.WEBRTC_ANSWER, handleAnswer);
    sock.on(SOCKET_EVENTS.WEBRTC_ICE_CANDIDATE, handleIce);
    sock.on(SOCKET_EVENTS.CALL_MEDIA_STATE, handleMediaState);
    sock.on(SOCKET_EVENTS.SCREEN_SHARE_STARTED, handleScreenStarted);
    sock.on(SOCKET_EVENTS.SCREEN_SHARE_STOPPED, handleScreenStopped);
    sock.on(SOCKET_EVENTS.CALL_REACTION, handleReaction);
    sock.on(SOCKET_EVENTS.TRANSCRIPT_FINAL, handleCaptionEcho);

    return () => {
      sock.off(SOCKET_EVENTS.CALL_PEERS, handlePeers);
      sock.off(SOCKET_EVENTS.CALL_PEER_JOINED, handlePeerJoined);
      sock.off(SOCKET_EVENTS.CALL_PEER_LEFT, handlePeerLeft);
      sock.off(SOCKET_EVENTS.WEBRTC_OFFER, handleOffer);
      sock.off(SOCKET_EVENTS.WEBRTC_ANSWER, handleAnswer);
      sock.off(SOCKET_EVENTS.WEBRTC_ICE_CANDIDATE, handleIce);
      sock.off(SOCKET_EVENTS.CALL_MEDIA_STATE, handleMediaState);
      sock.off(SOCKET_EVENTS.SCREEN_SHARE_STARTED, handleScreenStarted);
      sock.off(SOCKET_EVENTS.SCREEN_SHARE_STOPPED, handleScreenStopped);
      sock.off(SOCKET_EVENTS.CALL_REACTION, handleReaction);
      sock.off(SOCKET_EVENTS.TRANSCRIPT_FINAL, handleCaptionEcho);
    };
  }, [sessionId, createPeerConnection, sendOfferToPeer, updateParticipant, removeParticipant, pushReaction]);

  useEffect(() => {
    return () => {
      if (lkRoomRef.current) {
        try {
          lkRoomRef.current.disconnect();
        } catch {
          // ignore
        }
      }
      lkAudioElsRef.current.forEach((el) => el.remove());
      lkAudioElsRef.current.clear();

      if (connectedRef.current && !lkRoomRef.current) {
        const sock = getSocket();
        if (sessionId) sock.emit(SOCKET_EVENTS.CALL_LEAVE, { sessionId });
      }
      for (const [, entry] of peersRef.current) {
        try {
          entry.pc.close();
        } catch {
          // ignore
        }
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [sessionId]);

  return {
    connected,
    connecting,
    transportMode,
    mediaError,
    localStream,
    screenStream,
    micEnabled,
    cameraEnabled,
    screenSharing,
    handRaised,
    captionsEnabled,
    liveCaption,
    reactions,
    participants,
    devices,
    selectedAudioId,
    selectedVideoId,
    connectCall,
    disconnectCall,
    startLocalMedia,
    stopLocalMedia,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
    toggleHandRaise,
    toggleCaptions,
    sendReaction,
    switchAudioDevice,
    switchVideoDevice,
  };
}
