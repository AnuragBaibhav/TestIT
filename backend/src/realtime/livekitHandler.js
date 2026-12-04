const { createParticipantToken, webhookReceiver, roomService } = require('../config/livekit');
const env = require('../config/env');

async function createSessionLiveKitToken({ sessionId, user, role = 'candidate' }) {
  const roomName = `testit_room_${sessionId}`;
  const normalizedRole = role === 'recruiter' || role === 'admin' ? 'examiner' : 'candidate';
  const token = await createParticipantToken({
    roomName,
    participantIdentity: `${normalizedRole}_${user._id}`,
    participantName: user.name,
    metadata: JSON.stringify({
      role: normalizedRole,
      userId: String(user._id),
      name: user.name,
      headline: user.headline || ''
    }),
    canPublish: true,
    canSubscribe: true,
    canPublishData: true
  });
  return {
    token,
    serverUrl: env.LIVEKIT_URL,
    roomName,
    role: normalizedRole
  };
}

async function handleLiveKitWebhook(rawBody, authHeader) {
  return webhookReceiver.receive(rawBody, authHeader);
}

async function listRoomParticipants(sessionId) {
  try {
    const roomName = `testit_room_${sessionId}`;
    return await roomService.listParticipants(roomName);
  } catch {
    return [];
  }
}

module.exports = { createSessionLiveKitToken, handleLiveKitWebhook, listRoomParticipants };
