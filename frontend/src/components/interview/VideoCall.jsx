"use client";

import { useState, useEffect, useRef } from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  PhoneOff,
  Hand,
  Smile,
  Captions,
  Settings,
  Users,
  Maximize2,
  Minimize2,
  LayoutGrid,
  Copy,
  Check,
  Pin,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";

const REACTION_EMOJIS = ["👍", "👏", "❤️", "🎉", "😂", "🤔"];

function MediaStreamVideo({ stream, muted = false, mirrored = false, className = "" }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = stream || null;
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={muted}
      className={`w-full h-full object-cover ${mirrored ? "-scale-x-100" : ""} ${className}`}
    />
  );
}

function VideoTile({
  name,
  role,
  stream,
  muted = false,
  mirrored = false,
  micEnabled = true,
  cameraEnabled = true,
  handRaised = false,
  isPinned = false,
  onPin,
  isSelf = false,
}) {
  const hasVideoTrack = Boolean(stream?.getVideoTracks()?.length) && cameraEnabled;

  return (
    <div
      className={`relative bg-[#1a1a1a] rounded-lg overflow-hidden border-2 ${
        handRaised ? "border-pop" : isPinned ? "border-sky" : "border-ink"
      } h-full min-h-[120px] group`}
    >
      {stream && (
        <MediaStreamVideo
          stream={stream}
          muted={muted}
          mirrored={mirrored}
          className={hasVideoTrack ? "opacity-100" : "opacity-0"}
        />
      )}

      {!hasVideoTrack && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1e1e24] text-paper">
          <div
            className={`w-14 h-14 rounded-full flex items-center justify-center border-2 border-ink font-display text-xl text-ink ${
              role === "examiner" || role === "recruiter" ? "bg-pop" : "bg-sky"
            }`}
          >
            {(name || "?")[0]?.toUpperCase()}
          </div>
          <span className="text-xs text-paper/70 mt-2 font-semibold">Camera off</span>
        </div>
      )}

      {/* Top status badges */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
        <div className="flex items-center gap-1">
          {handRaised && (
            <span className="px-2 py-0.5 bg-pop text-ink border border-ink rounded-full text-[11px] font-bold flex items-center gap-1">
              ✋ Raised
            </span>
          )}
        </div>
        {onPin && (
          <button
            type="button"
            onClick={onPin}
            className="pointer-events-auto opacity-0 group-hover:opacity-100 transition p-1 rounded bg-ink/80 text-paper border border-paper/30 hover:bg-sky hover:text-ink"
            title={isPinned ? "Unpin tile" : "Pin tile"}
          >
            <Pin className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Bottom identity + mic status */}
      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
        <span className="px-2 py-0.5 bg-ink/80 text-paper rounded text-xs font-bold truncate max-w-[75%]">
          {name} {isSelf ? "(You)" : ""}
        </span>
        <span
          className={`w-6 h-6 rounded-full flex items-center justify-center border border-ink ${
            micEnabled ? "bg-mint text-ink" : "bg-coral text-ink"
          }`}
          title={micEnabled ? "Mic active" : "Muted"}
        >
          {micEnabled ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
        </span>
      </div>
    </div>
  );
}

export default function VideoCall({
  sessionId,
  connected = false,
  connecting = false,
  transportMode = "idle",
  mediaError = "",
  onConnect,
  onDisconnect,
  onToggleMic,
  onToggleCamera,
  onToggleScreenShare,
  onToggleHandRaise,
  onToggleCaptions,
  onSendReaction,
  onSwitchAudioDevice,
  onSwitchVideoDevice,
  localStream = null,
  screenStream = null,
  micEnabled = true,
  cameraEnabled = true,
  screenSharing = false,
  handRaised = false,
  captionsEnabled = false,
  liveCaption = "",
  reactions = [],
  participants = [],
  devices = { audioInputs: [], videoInputs: [] },
  selectedAudioId = "",
  selectedVideoId = "",
  currentUser = "candidate",
  userName = "You",
}) {
  const [layout, setLayout] = useState("auto"); // auto | grid | spotlight
  const [pinnedId, setPinnedId] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [mirrorSelf, setMirrorSelf] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  const remoteScreenPeer = participants.find((p) => p.screenSharing && p.screenStream);
  const activeScreenStream = remoteScreenPeer?.screenStream || (screenSharing ? screenStream : null);
  const presenterName = remoteScreenPeer
    ? `${remoteScreenPeer.name || "Participant"} is presenting`
    : screenSharing
      ? "You are presenting your screen"
      : "";

  const isPresentationMode = Boolean(activeScreenStream) || layout === "spotlight" || Boolean(pinnedId);

  const handleCopyInvite = () => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/interview/${sessionId}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const containerClass = expanded
    ? "fixed inset-4 z-50 flex flex-col border-4 border-ink rounded-xl overflow-hidden bg-[#121216] shadow-hard-lg"
    : "flex flex-col h-full border-2 border-ink rounded-lg overflow-hidden bg-[#121216]";

  return (
    <div className={containerClass}>
      {/* Meet Top Strip */}
      <div className="px-3 py-1.5 bg-[#1b1b22] border-b border-paper/15 flex items-center justify-between text-paper text-xs shrink-0">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              connected ? "bg-mint animate-pulse" : "bg-mid"
            }`}
          />
          <span className="font-bold uppercase tracking-wide">
            {connected ? `Meet · ${participants.length + 1} in call` : "Meet · Ready"}
          </span>
          {connected && transportMode !== "idle" && (
            <Chip variant={transportMode === "livekit" ? "success" : "ai"}>
              {transportMode === "livekit" ? "HD STREAM" : "DIRECT CALL"}
            </Chip>
          )}
          {screenSharing && (
            <Chip variant="warning">Sharing Screen</Chip>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {connected && (
            <>
              <button
                type="button"
                onClick={() => setLayout((l) => (l === "grid" ? "auto" : "grid"))}
                className="p-1 rounded hover:bg-paper/10 text-paper"
                title={`Switch layout (${layout})`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowParticipants((v) => !v)}
                className={`p-1 rounded hover:bg-paper/10 ${showParticipants ? "bg-sky text-ink" : "text-paper"}`}
                title="Participants & Invite"
              >
                <Users className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowSettings((v) => !v)}
                className={`p-1 rounded hover:bg-paper/10 ${showSettings ? "bg-pop text-ink" : "text-paper"}`}
                title="Audio & Video Settings"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="p-1 rounded hover:bg-paper/10 text-paper"
            title={expanded ? "Restore size" : "Expand video stage"}
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Video Stage */}
      <div className="flex-1 relative overflow-hidden p-2 flex flex-col gap-2 min-h-[160px]">
        {!connected ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141418] text-paper p-4 text-center z-10">
            <div className="w-12 h-12 rounded-full bg-sky border-2 border-ink flex items-center justify-center mb-3 shadow-hard-sm">
              <Video className="w-6 h-6 text-ink" />
            </div>
            <p className="font-bold text-sm">Live Video &amp; Screen Share</p>
            <p className="text-xs text-paper/70 mt-1 max-w-xs">
              Connect camera, microphone, and screen sharing with the{" "}
              {currentUser === "examiner" ? "test taker" : "examiner"}.
            </p>
            {mediaError && <p className="text-xs text-pop mt-2">{mediaError}</p>}
            <Button variant="ai" size="sm" className="mt-3" onClick={onConnect} disabled={connecting}>
              {connecting ? "Connecting..." : "Join Meet Call"}
            </Button>
          </div>
        ) : activeScreenStream && layout !== "grid" ? (
          /* Google Meet Presentation Layout */
          <div className="flex-1 flex gap-2 min-h-0">
            <div className="flex-[3] relative bg-black rounded-lg overflow-hidden border-2 border-pop">
              <MediaStreamVideo stream={activeScreenStream} muted={screenSharing} className="!object-contain" />
              <div className="absolute top-2 left-2 flex items-center gap-2">
                <Chip variant="warning">{presenterName}</Chip>
                {screenSharing && (
                  <button
                    type="button"
                    onClick={onToggleScreenShare}
                    className="px-2 py-0.5 bg-coral text-ink border border-ink rounded text-xs font-bold"
                  >
                    Stop presenting
                  </button>
                )}
              </div>
            </div>
            <div className="flex-1 flex flex-col gap-2 min-w-[120px] max-w-[180px] overflow-y-auto">
              <div className="h-28 shrink-0">
                <VideoTile
                  name={userName}
                  role={currentUser}
                  stream={localStream}
                  muted
                  mirrored={mirrorSelf}
                  micEnabled={micEnabled}
                  cameraEnabled={cameraEnabled}
                  handRaised={handRaised}
                  isSelf
                />
              </div>
              {participants.map((p) => (
                <div key={p.socketId} className="h-28 shrink-0">
                  <VideoTile
                    name={p.name || "Participant"}
                    role={p.role}
                    stream={p.stream}
                    micEnabled={p.micEnabled !== false}
                    cameraEnabled={p.cameraEnabled !== false}
                    handRaised={p.handRaised}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Grid / Auto Layout */
          <div
            className={`flex-1 grid gap-2 min-h-0 ${
              participants.length === 0
                ? "grid-cols-1"
                : participants.length === 1
                  ? "grid-cols-2"
                  : "grid-cols-2 auto-rows-fr"
            }`}
          >
            {participants.map((p) => (
              <VideoTile
                key={p.socketId}
                name={p.name || "Participant"}
                role={p.role}
                stream={p.stream}
                micEnabled={p.micEnabled !== false}
                cameraEnabled={p.cameraEnabled !== false}
                handRaised={p.handRaised}
                isPinned={pinnedId === p.socketId}
                onPin={() => setPinnedId((id) => (id === p.socketId ? null : p.socketId))}
              />
            ))}
            <VideoTile
              name={userName}
              role={currentUser}
              stream={localStream}
              muted
              mirrored={mirrorSelf}
              micEnabled={micEnabled}
              cameraEnabled={cameraEnabled}
              handRaised={handRaised}
              isPinned={pinnedId === "self"}
              onPin={() => setPinnedId((id) => (id === "self" ? null : "self"))}
              isSelf
            />
          </div>
        )}

        {/* Floating Emoji Reactions */}
        {reactions.length > 0 && (
          <div className="absolute bottom-3 left-3 flex gap-2 pointer-events-none z-20">
            {reactions.map((r) => (
              <div
                key={r.id}
                className="px-2 py-1 bg-paper/95 border-2 border-ink rounded-full shadow-hard-sm text-sm font-bold animate-bounce flex items-center gap-1"
              >
                <span>{r.emoji}</span>
                <span className="text-[10px] text-ink">{r.senderName}</span>
              </div>
            ))}
          </div>
        )}

        {/* Live Captions Bar */}
        {captionsEnabled && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 max-w-[90%] px-3 py-1 bg-ink/90 text-paper border border-paper/30 rounded text-xs font-medium text-center z-20 truncate">
            {liveCaption || "Listening for live captions..."}
          </div>
        )}

        {/* Media warning banner */}
        {connected && mediaError && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1 bg-pop text-ink border-2 border-ink rounded text-[11px] font-bold z-20">
            {mediaError}
          </div>
        )}

        {/* Participants Popover */}
        {showParticipants && (
          <div className="absolute top-2 right-2 w-64 bg-paper text-ink border-2 border-ink rounded-lg shadow-hard p-3 z-30 text-xs">
            <div className="flex items-center justify-between pb-2 border-b-2 border-ink">
              <span className="font-bold uppercase">In Call ({participants.length + 1})</span>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-pop border border-ink rounded font-bold"
              >
                {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedLink ? "Copied" : "Copy Link"}
              </button>
            </div>
            <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="font-bold truncate">{userName} (You)</span>
                <span className="text-mid uppercase text-[10px]">{currentUser}</span>
              </div>
              {participants.map((p) => (
                <div key={p.socketId} className="flex items-center justify-between">
                  <span className="font-semibold truncate">
                    {p.handRaised ? "✋ " : ""}
                    {p.name || "Participant"}
                  </span>
                  <span className="text-mid uppercase text-[10px]">{p.role}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Device Settings Popover */}
        {showSettings && (
          <div className="absolute top-2 right-2 w-64 bg-paper text-ink border-2 border-ink rounded-lg shadow-hard p-3 z-30 text-xs space-y-2">
            <div className="flex items-center justify-between pb-1 border-b-2 border-ink">
              <span className="font-bold uppercase">Meet Settings</span>
              <button type="button" onClick={() => setShowSettings(false)} className="font-bold">
                ×
              </button>
            </div>
            <div>
              <label className="font-bold block mb-1">Microphone</label>
              <select
                value={selectedAudioId}
                onChange={(e) => onSwitchAudioDevice?.(e.target.value)}
                className="w-full h-7 px-2 border-2 border-ink rounded bg-fog"
              >
                <option value="">Default Microphone</option>
                {devices.audioInputs.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Mic ${d.deviceId.slice(0, 6)}`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Camera</label>
              <select
                value={selectedVideoId}
                onChange={(e) => onSwitchVideoDevice?.(e.target.value)}
                className="w-full h-7 px-2 border-2 border-ink rounded bg-fog"
              >
                <option value="">Default Camera</option>
                {devices.videoInputs.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Camera ${d.deviceId.slice(0, 6)}`}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 pt-1 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={mirrorSelf}
                onChange={(e) => setMirrorSelf(e.target.checked)}
              />
              Mirror self video
            </label>
          </div>
        )}
      </div>

      {/* Bottom Google Meet Control Bar */}
      {connected && (
        <div className="relative flex items-center justify-center flex-wrap gap-2 px-3 py-2 bg-[#1b1b22] border-t border-paper/15 shrink-0">
          {showReactions && (
            <div className="absolute bottom-14 left-1/2 -translate-x-1/2 flex gap-1.5 bg-paper border-2 border-ink rounded-full px-3 py-1.5 shadow-hard z-30">
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onSendReaction?.(emoji);
                    setShowReactions(false);
                  }}
                  className="text-lg hover:scale-125 transition"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleMic}
            className={`w-9 h-9 rounded-full flex items-center justify-center border-2 border-ink transition ${
              micEnabled ? "bg-paper text-ink" : "bg-coral text-ink"
            }`}
            title={micEnabled ? "Mute microphone" : "Unmute microphone"}
          >
            {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleCamera}
            className={`w-9 h-9 rounded-full flex items-center justify-center border-2 border-ink transition ${
              cameraEnabled ? "bg-paper text-ink" : "bg-coral text-ink"
            }`}
            title={cameraEnabled ? "Turn off camera" : "Turn on camera"}
          >
            {cameraEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleScreenShare}
            className={`w-9 h-9 rounded-full flex items-center justify-center border-2 border-ink transition ${
              screenSharing ? "bg-pop text-ink" : "bg-paper text-ink"
            }`}
            title={screenSharing ? "Stop sharing screen" : "Share screen"}
          >
            {screenSharing ? <MonitorOff className="w-4 h-4" /> : <MonitorUp className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleCaptions}
            className={`w-9 h-9 rounded-full flex items-center justify-center border-2 border-ink transition ${
              captionsEnabled ? "bg-sky text-ink" : "bg-paper text-ink"
            }`}
            title="Toggle Live Captions"
          >
            <Captions className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleHandRaise}
            className={`w-9 h-9 rounded-full flex items-center justify-center border-2 border-ink transition ${
              handRaised ? "bg-pop text-ink" : "bg-paper text-ink"
            }`}
            title={handRaised ? "Lower hand" : "Raise hand"}
          >
            <Hand className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowReactions((v) => !v)}
            className={`w-9 h-9 rounded-full flex items-center justify-center border-2 border-ink transition ${
              showReactions ? "bg-pop text-ink" : "bg-paper text-ink"
            }`}
            title="Send reaction"
          >
            <Smile className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onDisconnect}
            className="h-9 px-3 rounded-full flex items-center justify-center gap-1 bg-coral border-2 border-ink text-ink font-bold text-xs"
            title="Leave video call"
          >
            <PhoneOff className="w-4 h-4" />
            <span className="hidden sm:inline">Leave</span>
          </button>
        </div>
      )}
    </div>
  );
}
