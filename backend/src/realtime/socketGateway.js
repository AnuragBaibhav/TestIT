const { Server } = require('socket.io');
const mongoose = require('mongoose');
const env = require('../config/env');
const EVENTS = require('../sockets/events');
const orchestratorAgent = require('../agents/orchestrator/orchestrator.agent');
const IntegrityLog = require('../models/IntegrityLog');
const Session = require('../models/Session');
const logger = require('../utils/logger');

let ioInstance = null;

const roomCallPeers = new Map();
const roomLatestCode = new Map();
const socketRooms = new Map();
const codePersistTimers = new Map();

function buildSessionFilter(sessionId) {
  return mongoose.Types.ObjectId.isValid(sessionId)
    ? { _id: sessionId }
    : { roomCode: sessionId };
}

async function persistSessionUpdate(sessionId, update) {
  if (!sessionId || mongoose.connection.readyState !== 1) return;
  try {
    await Session.updateOne(buildSessionFilter(sessionId), update);
  } catch (err) {
    logger.debug(`Session persist skipped (${sessionId}): ${err.message}`);
  }
}

function scheduleCodePersist(sessionId, language, code) {
  if (!sessionId || mongoose.connection.readyState !== 1) return;
  if (codePersistTimers.has(sessionId)) {
    clearTimeout(codePersistTimers.get(sessionId));
  }
  const timer = setTimeout(() => {
    codePersistTimers.delete(sessionId);
    persistSessionUpdate(sessionId, {
      $set: {
        latestCode: {
          language: language || 'javascript',
          code: code || '',
          updatedAt: new Date()
        }
      }
    });
  }, 1500);
  codePersistTimers.set(sessionId, timer);
}

function getPeersMap(sessionId) {
  if (!roomCallPeers.has(sessionId)) {
    roomCallPeers.set(sessionId, new Map());
  }
  return roomCallPeers.get(sessionId);
}

function cleanupSocketFromCall(socket, sessionId) {
  const peers = roomCallPeers.get(sessionId);
  if (!peers || !peers.has(socket.id)) return;
  peers.delete(socket.id);
  socket.to(sessionId).emit(EVENTS.CALL_PEER_LEFT, {
    sessionId,
    socketId: socket.id
  });
  if (peers.size === 0) {
    roomCallPeers.delete(sessionId);
  }
}

function initSocketGateway(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: [
        env.FRONTEND_URL,
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3002'
      ],
      credentials: true
    }
  });

  ioInstance.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.id}`);

    socket.on(EVENTS.JOIN_SESSION, ({ sessionId, user }) => {
      if (!sessionId) return;
      socket.join(sessionId);
      if (!socketRooms.has(socket.id)) {
        socketRooms.set(socket.id, new Set());
      }
      socketRooms.get(socket.id).add(sessionId);
      logger.info(`Socket ${socket.id} joined session room ${sessionId}`);

      if (user?.role === 'candidate') {
        socket.to(sessionId).emit('candidate:joined', { sessionId, user });
      }

      const latest = roomLatestCode.get(sessionId);
      if (latest) {
        socket.emit(EVENTS.CODE_SYNC, { sessionId, code: latest.code });
        if (latest.language) {
          socket.emit(EVENTS.CODE_LANGUAGE_CHANGE, { sessionId, language: latest.language });
        }
      }

      const peers = roomCallPeers.get(sessionId);
      if (peers && peers.size > 0) {
        socket.emit(EVENTS.CALL_PEERS, {
          sessionId,
          peers: Array.from(peers.values()).filter((p) => p.socketId !== socket.id)
        });
      }
    });

    socket.on(EVENTS.LEAVE_SESSION, ({ sessionId }) => {
      if (!sessionId) return;
      cleanupSocketFromCall(socket, sessionId);
      socket.leave(sessionId);
      socketRooms.get(socket.id)?.delete(sessionId);
    });

    socket.on(EVENTS.TRANSCRIPT_FINAL, async ({ sessionId, currentRound, question, text, speaker, senderName }) => {
      if (!sessionId || !text) return;
      const entry = {
        id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        speaker: speaker || 'candidate',
        agent: senderName || (speaker === 'examiner' ? 'EXAMINER' : 'CANDIDATE'),
        text,
        timestamp: new Date().toISOString().slice(11, 19)
      };
      ioInstance.to(sessionId).emit(EVENTS.TRANSCRIPT_FINAL, entry);

      persistSessionUpdate(sessionId, {
        $push: {
          transcript: {
            speaker: entry.speaker,
            agent: entry.agent,
            text: entry.text,
            timestamp: entry.timestamp
          }
        }
      });

      if (entry.speaker === 'candidate' && currentRound !== 'CAPTION_ONLY') {
        try {
          ioInstance.to(sessionId).emit(EVENTS.AGENT_SPEAKING, { speaking: true });
          const turn = await orchestratorAgent.processCandidateTurn({
            sessionId,
            currentRound: currentRound || 'TECHNICAL',
            question: question || '',
            answer: text
          });

          const aiEntry = {
            id: `ai_${Date.now()}`,
            speaker: 'ai',
            agent: turn.agent,
            text: turn.nextQuestion,
            timestamp: new Date().toISOString().slice(11, 19)
          };
          ioInstance.to(sessionId).emit(EVENTS.AGENT_QUESTION, {
            question: turn.nextQuestion,
            entry: aiEntry
          });
          persistSessionUpdate(sessionId, {
            $push: {
              transcript: {
                speaker: 'ai',
                agent: aiEntry.agent,
                text: aiEntry.text,
                timestamp: aiEntry.timestamp
              }
            }
          });
        } catch (err) {
          logger.warn(`Orchestrator turn skipped: ${err.message}`);
        } finally {
          ioInstance.to(sessionId).emit(EVENTS.AGENT_SPEAKING, { speaking: false });
        }
      }
    });

    socket.on(EVENTS.TRANSCRIPT_PARTIAL, ({ sessionId, text, speaker }) => {
      if (!sessionId) return;
      socket.to(sessionId).emit(EVENTS.TRANSCRIPT_PARTIAL, { text, speaker: speaker || 'candidate' });
    });

    socket.on(EVENTS.INTEGRITY_EVENT, async ({ sessionId, candidateId, eventType, details }) => {
      if (!sessionId) return;
      socket.to(sessionId).emit(EVENTS.INTEGRITY_EVENT, {
        id: `int_${Date.now()}`,
        sessionId,
        eventType,
        details: details || {},
        timestamp: new Date().toISOString()
      });

      try {
        if (candidateId && mongoose.Types.ObjectId.isValid(sessionId) && mongoose.Types.ObjectId.isValid(candidateId)) {
          await IntegrityLog.create({ sessionId, candidateId, eventType, details });
        }
      } catch (err) {
        logger.warn(`Integrity log socket save skipped: ${err.message}`);
      }
    });

    socket.on(EVENTS.CODE_SYNC, ({ sessionId, code, language }) => {
      if (!sessionId) return;
      const existing = roomLatestCode.get(sessionId) || {};
      const nextLang = language || existing.language || 'javascript';
      roomLatestCode.set(sessionId, {
        ...existing,
        code: code ?? existing.code ?? '',
        language: nextLang,
        updatedAt: Date.now()
      });
      socket.to(sessionId).emit(EVENTS.CODE_SYNC, { sessionId, code });
      scheduleCodePersist(sessionId, nextLang, code);
    });

    socket.on(EVENTS.CODE_LANGUAGE_CHANGE, ({ sessionId, language }) => {
      if (!sessionId || !language) return;
      const existing = roomLatestCode.get(sessionId) || {};
      roomLatestCode.set(sessionId, { ...existing, language, updatedAt: Date.now() });
      socket.to(sessionId).emit(EVENTS.CODE_LANGUAGE_CHANGE, { sessionId, language });
      scheduleCodePersist(sessionId, language, existing.code || '');
    });

    socket.on(EVENTS.CODE_OUTPUT, ({ sessionId, output }) => {
      if (!sessionId) return;
      socket.to(sessionId).emit(EVENTS.CODE_OUTPUT, { sessionId, output });
    });

    socket.on(EVENTS.CODE_RESULT, ({ sessionId, results, passedCount, totalCount }) => {
      if (!sessionId) return;
      socket.to(sessionId).emit(EVENTS.CODE_RESULT, { sessionId, results, passedCount, totalCount });
    });

    socket.on(EVENTS.MODE_CHANGE, ({ sessionId, mode }) => {
      if (!sessionId || !mode) return;
      socket.to(sessionId).emit(EVENTS.MODE_CHANGE, { sessionId, mode });
    });

    socket.on(EVENTS.CHAT_MESSAGE, (msg) => {
      if (!msg?.sessionId || !msg?.text) return;
      socket.to(msg.sessionId).emit(EVENTS.CHAT_MESSAGE, msg);
      persistSessionUpdate(msg.sessionId, {
        $push: {
          chatHistory: {
            id: msg.id || `msg_${Date.now()}`,
            sender: msg.sender || 'candidate',
            senderName: msg.senderName || '',
            text: msg.text,
            time: msg.time || ''
          }
        }
      });
    });

    socket.on(EVENTS.EXAMINER_JOINED, ({ sessionId, name }) => {
      if (!sessionId) return;
      socket.to(sessionId).emit(EVENTS.EXAMINER_JOINED, { sessionId, name: name || 'Examiner' });
      const latest = roomLatestCode.get(sessionId);
      if (latest) {
        socket.emit(EVENTS.CODE_SYNC, { sessionId, code: latest.code });
        if (latest.language) {
          socket.emit(EVENTS.CODE_LANGUAGE_CHANGE, { sessionId, language: latest.language });
        }
      }
    });

    socket.on(EVENTS.EXAMINER_LEFT, ({ sessionId }) => {
      if (!sessionId) return;
      socket.to(sessionId).emit(EVENTS.EXAMINER_LEFT, { sessionId });
    });

    socket.on(EVENTS.EXAMINER_PUSH_QUESTION, ({ sessionId, question, mode }) => {
      if (!sessionId || !question) return;
      ioInstance.to(sessionId).emit(EVENTS.EXAMINER_PUSH_QUESTION, { sessionId, question, mode });
      persistSessionUpdate(sessionId, {
        $set: {
          currentQuestion: question,
          ...(mode === 'coding' || mode === 'voice' ? { mode } : {})
        }
      });
    });

    socket.on(EVENTS.EXAMINER_PUSH_PROBLEM, ({ sessionId, problem }) => {
      if (!sessionId || !problem) return;
      ioInstance.to(sessionId).emit(EVENTS.EXAMINER_PUSH_PROBLEM, { sessionId, problem });
      if (problem.id) {
        persistSessionUpdate(sessionId, { $set: { currentProblemId: problem.id, mode: 'coding' } });
      }
    });

    socket.on(EVENTS.EXAMINER_NOTE, ({ sessionId, note }, ack) => {
      if (typeof ack === 'function') ack({ saved: true, sessionId, length: (note || '').length });
    });

    socket.on(EVENTS.EXAMINER_RATING, ({ sessionId, category, score }) => {
      if (!sessionId) return;
      socket.to(sessionId).emit(EVENTS.EXAMINER_RATING, { sessionId, category, score });
    });

    socket.on(EVENTS.CALL_JOIN, ({ sessionId, user }) => {
      if (!sessionId) return;
      socket.join(sessionId);
      const peers = getPeersMap(sessionId);
      const existingPeers = Array.from(peers.values()).filter((p) => p.socketId !== socket.id);

      const peerInfo = {
        socketId: socket.id,
        identity: user?.id || socket.id,
        name: user?.name || (user?.role === 'examiner' ? 'Examiner' : 'Test Taker'),
        role: user?.role || 'candidate',
        micEnabled: user?.micEnabled !== false,
        cameraEnabled: user?.cameraEnabled !== false,
        screenSharing: Boolean(user?.screenSharing),
        screenStreamId: user?.screenStreamId || null,
        handRaised: false
      };

      peers.set(socket.id, peerInfo);

      socket.emit(EVENTS.CALL_PEERS, { sessionId, peers: existingPeers });
      socket.to(sessionId).emit(EVENTS.CALL_PEER_JOINED, { sessionId, peer: peerInfo });
    });

    socket.on(EVENTS.CALL_LEAVE, ({ sessionId }) => {
      if (!sessionId) return;
      cleanupSocketFromCall(socket, sessionId);
    });

    socket.on(EVENTS.WEBRTC_OFFER, ({ sessionId, to, offer, meta }) => {
      if (!to || !offer) return;
      ioInstance.to(to).emit(EVENTS.WEBRTC_OFFER, {
        sessionId,
        from: socket.id,
        offer,
        meta
      });
    });

    socket.on(EVENTS.WEBRTC_ANSWER, ({ sessionId, to, answer }) => {
      if (!to || !answer) return;
      ioInstance.to(to).emit(EVENTS.WEBRTC_ANSWER, {
        sessionId,
        from: socket.id,
        answer
      });
    });

    socket.on(EVENTS.WEBRTC_ICE_CANDIDATE, ({ sessionId, to, candidate }) => {
      if (!to || !candidate) return;
      ioInstance.to(to).emit(EVENTS.WEBRTC_ICE_CANDIDATE, {
        sessionId,
        from: socket.id,
        candidate
      });
    });

    socket.on(EVENTS.CALL_MEDIA_STATE, ({ sessionId, micEnabled, cameraEnabled, screenSharing, screenStreamId, handRaised }) => {
      if (!sessionId) return;
      const peers = roomCallPeers.get(sessionId);
      if (peers && peers.has(socket.id)) {
        const current = peers.get(socket.id);
        peers.set(socket.id, {
          ...current,
          ...(micEnabled !== undefined ? { micEnabled } : {}),
          ...(cameraEnabled !== undefined ? { cameraEnabled } : {}),
          ...(screenSharing !== undefined ? { screenSharing } : {}),
          ...(screenStreamId !== undefined ? { screenStreamId } : {}),
          ...(handRaised !== undefined ? { handRaised } : {})
        });
      }
      socket.to(sessionId).emit(EVENTS.CALL_MEDIA_STATE, {
        sessionId,
        socketId: socket.id,
        micEnabled,
        cameraEnabled,
        screenSharing,
        screenStreamId,
        handRaised
      });
    });

    socket.on(EVENTS.CALL_REACTION, ({ sessionId, id, emoji, senderName, role }) => {
      if (!sessionId || !emoji) return;
      socket.to(sessionId).emit(EVENTS.CALL_REACTION, {
        sessionId,
        id: id || `react_${Date.now()}`,
        emoji,
        senderName,
        role
      });
    });

    socket.on(EVENTS.SCREEN_SHARE_STARTED, ({ sessionId, streamId, senderName }) => {
      if (!sessionId) return;
      const peers = roomCallPeers.get(sessionId);
      if (peers && peers.has(socket.id)) {
        const current = peers.get(socket.id);
        peers.set(socket.id, { ...current, screenSharing: true, screenStreamId: streamId || current.screenStreamId });
      }
      socket.to(sessionId).emit(EVENTS.SCREEN_SHARE_STARTED, {
        sessionId,
        socketId: socket.id,
        streamId,
        senderName
      });
    });

    socket.on(EVENTS.SCREEN_SHARE_STOPPED, ({ sessionId }) => {
      if (!sessionId) return;
      const peers = roomCallPeers.get(sessionId);
      if (peers && peers.has(socket.id)) {
        const current = peers.get(socket.id);
        peers.set(socket.id, { ...current, screenSharing: false, screenStreamId: null });
      }
      socket.to(sessionId).emit(EVENTS.SCREEN_SHARE_STOPPED, {
        sessionId,
        socketId: socket.id
      });
    });

    socket.on('disconnect', () => {
      const joined = socketRooms.get(socket.id);
      if (joined) {
        for (const sessionId of joined) {
          cleanupSocketFromCall(socket, sessionId);
        }
        socketRooms.delete(socket.id);
      }
      logger.debug(`Socket disconnected: ${socket.id}`);
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

module.exports = { initSocketGateway, getIO };
