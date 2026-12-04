const { AccessToken, RoomServiceClient, WebhookReceiver } = require('livekit-server-sdk');
const env = require('./env');

const roomService = new RoomServiceClient(env.LIVEKIT_URL, env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET);
const webhookReceiver = new WebhookReceiver(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET);

async function createParticipantToken({
  roomName,
  participantIdentity,
  participantName,
  metadata = '',
  canPublish = true,
  canSubscribe = true,
  canPublishData = true
}) {
  const at = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
    identity: participantIdentity,
    name: participantName,
    metadata,
    ttl: '2h'
  });
  at.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish,
    canSubscribe,
    canPublishData
  });
  return await at.toJwt();
}

module.exports = { roomService, webhookReceiver, createParticipantToken };
