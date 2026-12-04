const { SESSION_STATUS } = require('./constants');

function extractRoomIdentifier(rawInput) {
  const trimmed = decodeURIComponent(String(rawInput || '')).trim();
  if (!trimmed || trimmed.length > 128 || /\s/.test(trimmed)) return '';
  return trimmed;
}

function computeMeetMeta(session) {
  const scheduledTime = session.scheduledAt || session.startedAt || session.createdAt;
  const durationMinutes = Number(session.durationMinutes) || 30;
  const graceWindowMs = (durationMinutes + 30) * 60 * 1000;

  const wasPresent = Boolean(
    session.candidateJoinedAt ||
      session.checkIn?.checkedInAt ||
      session.checkIn?.consent ||
      (Array.isArray(session.codeSubmissions) && session.codeSubmissions.length > 0) ||
      (Array.isArray(session.transcript) && session.transcript.some((t) => t.speaker === 'candidate'))
  );

  const scheduledMs = scheduledTime ? new Date(scheduledTime).getTime() : 0;
  const isExpiredScheduled =
    session.status === SESSION_STATUS.SCHEDULED &&
    scheduledMs > 0 &&
    Date.now() > scheduledMs + graceWindowMs;

  let meetBucket = 'upcoming';
  if (
    session.status === SESSION_STATUS.COMPLETED ||
    session.status === SESSION_STATUS.CANCELLED ||
    isExpiredScheduled
  ) {
    meetBucket = 'past';
  } else if (session.status === SESSION_STATUS.LIVE) {
    meetBucket = 'live';
  }

  let attendance = 'scheduled';
  if (wasPresent) {
    attendance = 'present';
  } else if (meetBucket === 'past') {
    attendance = 'absent';
  } else if (meetBucket === 'live') {
    attendance = 'awaiting';
  }

  return {
    meetBucket,
    attendance,
    wasPresent,
    scheduledAt: scheduledTime
  };
}

module.exports = {
  extractRoomIdentifier,
  computeMeetMeta
};
