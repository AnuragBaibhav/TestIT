const redis = require('../../config/redis');

const MEMORY_TTL_SECONDS = 7200; // 2 hours
const localMemory = new Map();

async function getSessionMemory(sessionId) {
  if (!redis) return localMemory.get(sessionId) || { difficulty: 3, history: [] };
  const raw = await redis.get(`agent:memory:${sessionId}`);
  return raw ? JSON.parse(raw) : { difficulty: 3, history: [] };
}

async function appendSessionMemory(sessionId, turn) {
  const current = await getSessionMemory(sessionId);
  current.history.push(turn);
  if (!redis) {
    localMemory.set(sessionId, current);
    return current;
  }
  await redis.set(`agent:memory:${sessionId}`, JSON.stringify(current), 'EX',
MEMORY_TTL_SECONDS);
  return current;
}

module.exports = { getSessionMemory, appendSessionMemory };
