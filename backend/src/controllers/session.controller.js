const mongoose = require('mongoose');
const Session = require('../models/Session');
const IntegrityLog = require('../models/IntegrityLog');
const { createSessionLiveKitToken } = require('../realtime/livekitHandler');
const { runTestCases } = require('../sandbox/testCaseRunner');
const { listCodingProblems, getCodingProblemById } = require('../services/codingProblems.service');
const { generateOrGetReport } = require('../services/report.service');
const { getIO } = require('../realtime/socketGateway');
const EVENTS = require('../sockets/events');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, ApiError } = require('../utils/apiResponse');
const { SESSION_STATUS } = require('../utils/constants');
const { extractRoomIdentifier, computeMeetMeta } = require('../utils/sessionHelpers');

async function findSessionByIdOrCode(sessionIdParam) {
  const cleanId = extractRoomIdentifier(sessionIdParam);
  if (!cleanId) return null;
  if (mongoose.Types.ObjectId.isValid(cleanId)) {
    const found = await Session.findById(cleanId);
    if (found) return found;
  }
  return Session.findOne({ roomCode: cleanId });
}

async function requireExistingSession(sessionIdParam, user = null, { markCandidatePresence = false } = {}) {
  const session = await findSessionByIdOrCode(sessionIdParam);
  if (!session) {
    throw new ApiError(404, 'Invalid meeting link or room code. Check with your examiner and try again.');
  }
  if (session.status === SESSION_STATUS.CANCELLED) {
    throw new ApiError(410, 'This meeting session was cancelled.');
  }

  let dirty = false;
  if (user && user.role === 'candidate') {
    if (!session.candidateId) {
      session.candidateId = user._id;
      dirty = true;
    }
    if (markCandidatePresence && !session.candidateJoinedAt) {
      session.candidateJoinedAt = new Date();
      dirty = true;
    }
  }
  if (dirty) await session.save();
  return session;
}

const validateSession = asyncHandler(async (req, res) => {
  const session = await requireExistingSession(req.params.sessionId);
  const meta = computeMeetMeta(session);
  return sendSuccess(res, {
    valid: true,
    session: {
      id: String(session._id),
      roomCode: session.roomCode || String(session._id),
      roleTitle: session.roleTitle,
      status: session.status,
      durationMinutes: session.durationMinutes || 30,
      scheduledAt: meta.scheduledAt,
      meetBucket: meta.meetBucket,
      attendance: meta.attendance
    }
  });
});

const createPracticeSession = asyncHandler(async (req, res) => {
  const { roleTitle } = req.body || {};
  const roomCode = `session_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date();
  const session = await Session.create({
    roomCode,
    candidateId: req.user._id,
    roleTitle: roleTitle || req.user.headline || 'Technical Coding Interview',
    durationMinutes: 30,
    status: SESSION_STATUS.LIVE,
    mode: 'coding',
    currentProblemId: 'two-sum',
    scheduledAt: now,
    startedAt: now,
    candidateJoinedAt: now
  });
  return sendSuccess(res, { session, roomCode }, 201);
});

const getSession = asyncHandler(async (req, res) => {
  const session = await requireExistingSession(req.params.sessionId, req.user, {
    markCandidatePresence: req.user?.role === 'candidate'
  });
  const populated = await Session.findById(session._id).populate(
    'candidateId',
    'name email headline skills avatarUrl'
  );
  const problems = listCodingProblems();
  const currentProblem = getCodingProblemById(populated.currentProblemId);
  return sendSuccess(res, { session: populated, problems, currentProblem });
});

const getProblems = asyncHandler(async (_req, res) => {
  const problems = listCodingProblems();
  return sendSuccess(res, { problems });
});

const selectProblem = asyncHandler(async (req, res) => {
  const { problemId } = req.body;
  const session = await requireExistingSession(req.params.sessionId, req.user);
  const problem = getCodingProblemById(problemId);
  session.currentProblemId = problem.id;
  await session.save();
  return sendSuccess(res, { problem });
});

const checkInSession = asyncHandler(async (req, res) => {
  const session = await requireExistingSession(req.params.sessionId, req.user, {
    markCandidatePresence: req.user?.role === 'candidate'
  });
  session.checkIn = {
    micOk: Boolean(req.body.micOk),
    latencyMs: Number(req.body.latencyMs) || 0,
    consent: Boolean(req.body.consent ?? true),
    checkedInAt: new Date()
  };
  await session.save();
  return sendSuccess(res, { session });
});

const startSession = asyncHandler(async (req, res) => {
  const session = await requireExistingSession(req.params.sessionId, req.user, {
    markCandidatePresence: req.user?.role === 'candidate'
  });
  session.status = SESSION_STATUS.LIVE;
  if (!session.startedAt) session.startedAt = new Date();
  await session.save();
  return sendSuccess(res, { session });
});

const getLiveKitToken = asyncHandler(async (req, res) => {
  await requireExistingSession(req.params.sessionId, req.user);
  const data = await createSessionLiveKitToken({
    sessionId: req.params.sessionId,
    user: req.user,
    role: req.user.role === 'recruiter' || req.user.role === 'admin' ? 'recruiter' : 'candidate'
  });
  return sendSuccess(res, data);
});

const repeatQuestion = asyncHandler(async (req, res) => {
  const session = await requireExistingSession(req.params.sessionId, req.user);
  return sendSuccess(res, { question: session.currentQuestion });
});

const runCode = asyncHandler(async (req, res) => {
  const { language = 'javascript', code = '', stdin = '', testCases = [], problemId } = req.body;
  const session = await requireExistingSession(req.params.sessionId, req.user, {
    markCandidatePresence: req.user?.role === 'candidate'
  });
  const problem = problemId ? getCodingProblemById(problemId) : null;
  const result = await runTestCases({
    language,
    code,
    stdin,
    testCases: Array.isArray(testCases) && testCases.length > 0 ? testCases : [],
    functionName: problem?.functionName || ''
  });

  session.latestCode = { language, code, updatedAt: new Date() };
  await session.save();

  const io = getIO();
  if (io && req.params.sessionId) {
    io.to(req.params.sessionId).emit(EVENTS.CODE_OUTPUT, {
      sessionId: req.params.sessionId,
      output: result
    });
  }

  return sendSuccess(res, result);
});

const submitCode = asyncHandler(async (req, res) => {
  const { language = 'javascript', code = '', testCases, problemId } = req.body;
  const session = await requireExistingSession(req.params.sessionId, req.user, {
    markCandidatePresence: req.user?.role === 'candidate'
  });
  const problem = getCodingProblemById(problemId || session.currentProblemId);
  const activeCases = Array.isArray(testCases) && testCases.length > 0 ? testCases : problem.testCases;

  const outcome = await runTestCases({
    language,
    code,
    testCases: activeCases,
    functionName: problem.functionName
  });

  const results = outcome.results || [];
  const passedCount = results.filter((r) => r.passed).length;

  session.codeSubmissions.push({
    problemId: problem.id,
    language,
    code,
    passedCount,
    totalCount: results.length,
    submittedAt: new Date()
  });
  session.latestCode = { language, code, updatedAt: new Date() };
  session.currentProblemId = problem.id;
  await session.save();

  const io = getIO();
  if (io && req.params.sessionId) {
    io.to(req.params.sessionId).emit(EVENTS.CODE_RESULT, {
      sessionId: req.params.sessionId,
      results,
      passedCount,
      totalCount: results.length
    });
  }

  return sendSuccess(res, { results, passedCount, totalCount: results.length, problemId: problem.id });
});

const requestHint = asyncHandler(async (req, res) => {
  const session = await requireExistingSession(req.params.sessionId, req.user);
  const problem = getCodingProblemById(session.currentProblemId);
  return sendSuccess(res, {
    hint:
      problem?.hints?.[0] ||
      'Break the problem into substeps and look for O(n) lookup structures such as hash maps or stacks.'
  });
});

const logIntegrityEvent = asyncHandler(async (req, res) => {
  const session = await requireExistingSession(req.params.sessionId, req.user);
  const { eventType = 'tabSwitches', details = {} } = req.body;
  const allowed = ['tabSwitches', 'pasteEvents', 'extraVoices', 'blurEvents'];
  const normalizedType = allowed.includes(eventType) ? eventType : 'tabSwitches';

  await IntegrityLog.create({
    sessionId: session._id,
    candidateId: req.user._id,
    eventType: normalizedType,
    details
  });
  return sendSuccess(res, { logged: true }, 201);
});

const endSession = asyncHandler(async (req, res) => {
  const session = await requireExistingSession(req.params.sessionId, req.user);
  session.status = SESSION_STATUS.COMPLETED;
  session.endedAt = new Date();
  await session.save();

  const report = session.candidateId
    ? await generateOrGetReport(session._id, session.candidateId, { forceRefresh: true })
    : null;
  const io = getIO();
  if (io && req.params.sessionId) {
    io.to(req.params.sessionId).emit(EVENTS.SESSION_ENDED, { sessionId: req.params.sessionId });
  }
  return sendSuccess(res, { session, report });
});

module.exports = {
  validateSession,
  createPracticeSession,
  getSession,
  getProblems,
  selectProblem,
  checkInSession,
  startSession,
  getLiveKitToken,
  repeatQuestion,
  runCode,
  submitCode,
  requestHint,
  logIntegrityEvent,
  endSession
};
