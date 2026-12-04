const mongoose = require('mongoose');
const Interview = require('../models/Interview');
const Session = require('../models/Session');
const Report = require('../models/Report');
const IntegrityLog = require('../models/IntegrityLog');
const RubricScore = require('../models/RubricScore');
const User = require('../models/User');
const { createSessionLiveKitToken } = require('../realtime/livekitHandler');
const { listCodingProblems, getCodingProblemById } = require('../services/codingProblems.service');
const { generateOrGetReport } = require('../services/report.service');
const { getIO } = require('../realtime/socketGateway');
const EVENTS = require('../sockets/events');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, ApiError } = require('../utils/apiResponse');
const { SESSION_STATUS } = require('../utils/constants');
const { extractRoomIdentifier, computeMeetMeta } = require('../utils/sessionHelpers');

function findSessionQuery(sessionId) {
  const cleanId = extractRoomIdentifier(sessionId);
  if (!cleanId) return { _id: null };
  return mongoose.Types.ObjectId.isValid(cleanId)
    ? { _id: cleanId }
    : { roomCode: cleanId };
}

const getDashboard = asyncHandler(async (req, res) => {
  const [activeInterviews, sessions, reports, flaggedCount] = await Promise.all([
    Session.countDocuments({ status: { $in: [SESSION_STATUS.LIVE, SESSION_STATUS.SCHEDULED] } }),
    Session.find()
      .populate('candidateId', 'name email headline')
      .sort({ createdAt: -1 })
      .limit(30),
    Report.find().limit(200),
    Session.countDocuments({ status: SESSION_STATUS.FLAGGED })
  ]);

  const avgScore =
    reports.length > 0
      ? Math.round(reports.reduce((s, r) => s + (r.overallScore || 0), 0) / reports.length)
      : 0;

  const reportBySession = new Map(reports.map((r) => [String(r.sessionId), r.overallScore]));

  const recentInterviews = sessions.map((s) => {
    const meta = computeMeetMeta(s);
    return {
      id: String(s._id),
      sessionId: s.roomCode || String(s._id),
      name: s.candidateId?.name || s.invitedCandidateEmail || 'Unassigned Candidate',
      email: s.candidateId?.email || s.invitedCandidateEmail || '',
      role: s.roleTitle || 'Technical Interview',
      status: s.status || 'scheduled',
      meetBucket: meta.meetBucket,
      attendance: meta.attendance,
      scheduledAt: meta.scheduledAt,
      score: reportBySession.get(String(s._id)) ?? null,
      decision: s.recruiterDecision?.decision || 'Pending',
      submissionsCount: s.codeSubmissions?.length || 0,
      createdAt: s.createdAt
    };
  });

  // 7 real score histogram buckets: 0-14, 15-29, 30-44, 45-59, 60-74, 75-89, 90-100
  const bucketCounts = [0, 0, 0, 0, 0, 0, 0];
  for (const r of reports) {
    const idx = Math.min(6, Math.floor((r.overallScore || 0) / 15));
    bucketCounts[idx] += 1;
  }
  const maxBucket = Math.max(1, ...bucketCounts);
  const scoreDistribution =
    reports.length > 0
      ? bucketCounts.map((c) => (c > 0 ? Math.max(12, Math.round((c / maxBucket) * 100)) : 4))
      : [];

  return sendSuccess(res, {
    metrics: {
      activeInterviews,
      candidatesScreened: sessions.length,
      averageScore: avgScore,
      flaggedCount
    },
    scoreDistribution,
    recentInterviews
  });
});

const listInterviews = asyncHandler(async (_req, res) => {
  const [sessions, reports] = await Promise.all([
    Session.find()
      .populate('candidateId', 'name email headline')
      .sort({ createdAt: -1 })
      .limit(100),
    Report.find().limit(200)
  ]);

  const reportBySession = new Map(reports.map((r) => [String(r.sessionId), r]));

  const interviews = sessions.map((s) => {
    const rep = reportBySession.get(String(s._id));
    const meta = computeMeetMeta(s);
    const ratings = s.examinerRatings || [];
    const avgRating =
      ratings.length > 0
        ? Number((ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length).toFixed(1))
        : null;

    return {
      _id: String(s._id),
      id: String(s._id),
      sessionId: s.roomCode || String(s._id),
      roleTitle: s.roleTitle,
      title: s.roleTitle,
      candidateName: s.candidateId?.name || s.invitedCandidateEmail || 'Awaiting Test Taker',
      candidateEmail: s.candidateId?.email || s.invitedCandidateEmail || '',
      status: s.status || 'scheduled',
      meetBucket: meta.meetBucket,
      attendance: meta.attendance,
      scheduledAt: meta.scheduledAt,
      durationMinutes: s.durationMinutes,
      score: rep?.overallScore ?? null,
      decision: s.recruiterDecision?.decision || 'Pending',
      avgExaminerRating: avgRating,
      submissionsCount: s.codeSubmissions?.length || 0,
      createdAt: s.createdAt
    };
  });

  return sendSuccess(res, { interviews });
});

const createQuickSession = asyncHandler(async (req, res) => {
  const {
    roleTitle = 'Full-Stack Developer',
    candidateEmail = '',
    durationMinutes = 30,
    roomCode,
    scheduledAt,
    status
  } = req.body;
  const normalizedEmail = String(candidateEmail || '').toLowerCase().trim();
  const candidate = normalizedEmail ? await User.findOne({ email: normalizedEmail }) : null;

  const generatedCode =
    (roomCode && String(roomCode).trim()) ||
    `room_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  const existing = await Session.findOne({ roomCode: generatedCode });
  if (existing) {
    throw new ApiError(409, `Room code "${generatedCode}" already exists. Choose a unique code.`);
  }

  const parsedScheduled = scheduledAt ? new Date(scheduledAt) : new Date();
  const isScheduled =
    status === SESSION_STATUS.SCHEDULED ||
    (scheduledAt && !Number.isNaN(parsedScheduled.getTime()) && parsedScheduled.getTime() > Date.now() + 60000);

  const session = await Session.create({
    roomCode: generatedCode,
    candidateId: candidate ? candidate._id : undefined,
    invitedCandidateEmail: normalizedEmail,
    examinerId: req.user._id,
    roleTitle,
    durationMinutes: Number(durationMinutes) || 30,
    status: isScheduled ? SESSION_STATUS.SCHEDULED : SESSION_STATUS.LIVE,
    mode: 'coding',
    currentProblemId: 'two-sum',
    scheduledAt: Number.isNaN(parsedScheduled.getTime()) ? new Date() : parsedScheduled,
    startedAt: isScheduled ? undefined : new Date()
  });

  return sendSuccess(
    res,
    {
      session,
      roomCode: generatedCode,
      candidateLink: `/interview/${generatedCode}`,
      examinerLink: `/recruiter/sessions/${generatedCode}`
    },
    201
  );
});

const listCandidates = asyncHandler(async (_req, res) => {
  const [users, sessions, reports] = await Promise.all([
    User.find({ role: 'candidate' }).sort({ createdAt: -1 }).limit(100),
    Session.find().sort({ createdAt: -1 }).limit(300),
    Report.find().limit(300)
  ]);

  const reportBySession = new Map(reports.map((r) => [String(r.sessionId), r.overallScore]));

  const candidates = users.map((u) => {
    const userSessions = sessions.filter((s) => s.candidateId && String(s.candidateId) === String(u._id));
    const userScores = userSessions
      .map((s) => reportBySession.get(String(s._id)))
      .filter((v) => typeof v === 'number');
    const avgScore =
      userScores.length > 0
        ? Math.round(userScores.reduce((a, b) => a + b, 0) / userScores.length)
        : null;
    const latestSession = userSessions[0];

    return {
      id: String(u._id),
      _id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.headline || 'No headline set',
      headline: u.headline || '',
      skills: u.skills || [],
      hasResume: Boolean(u.resume?.fileName || u.resume?.url),
      status: u.profileCompleted ? 'ready' : 'incomplete',
      sessionsCount: userSessions.length,
      sessionId: latestSession ? latestSession.roomCode || String(latestSession._id) : null,
      score: avgScore
    };
  });

  return sendSuccess(res, { candidates });
});

const recordDecision = asyncHandler(async (req, res) => {
  const { decision } = req.body;
  const { id } = req.params;
  const session = await Session.findOne(findSessionQuery(id));
  if (!session) throw new ApiError(404, 'Session not found');

  session.recruiterDecision = {
    decision,
    decidedBy: req.user._id,
    decidedAt: new Date()
  };
  await session.save();

  await Report.updateOne({ sessionId: session._id }, { $set: { recommendation: decision } });

  return sendSuccess(res, {
    interviewId: id,
    decision,
    decidedBy: req.user._id,
    decidedAt: session.recruiterDecision.decidedAt
  });
});

const bulkCandidateAction = asyncHandler(async (req, res) => {
  const { candidateIds = [], action = 'invite_round_2' } = req.body;
  return sendSuccess(res, { updatedCount: candidateIds.length, action });
});

const getSessionForExaminer = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const session = await Session.findOne(findSessionQuery(sessionId)).populate(
    'candidateId',
    'name email avatarUrl headline bio skills resume links'
  );

  if (!session) {
    throw new ApiError(404, 'Invalid meeting link or room code. Verify the code or create a new room.');
  }
  if (session.status === SESSION_STATUS.CANCELLED) {
    throw new ApiError(410, 'This meeting session was cancelled.');
  }

  let dirty = false;
  if (!session.examinerJoinedAt) {
    session.examinerJoinedAt = new Date();
    dirty = true;
  }
  if (session.status === SESSION_STATUS.SCHEDULED) {
    session.status = SESSION_STATUS.LIVE;
    if (!session.startedAt) session.startedAt = new Date();
    dirty = true;
  }
  if (dirty) await session.save();

  const integrityLogs = await IntegrityLog.find({ sessionId: session._id })
    .sort({ createdAt: -1 })
    .limit(50);

  const problems = listCodingProblems();
  const currentProblem = getCodingProblemById(session.currentProblemId);
  return sendSuccess(res, { session, integrityLogs, problems, currentProblem });
});

const endSessionByExaminer = asyncHandler(async (req, res) => {
  const session = await Session.findOne(findSessionQuery(req.params.sessionId));
  if (!session) throw new ApiError(404, 'Session not found');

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

const deleteSession = asyncHandler(async (req, res) => {
  const session = await Session.findOne(findSessionQuery(req.params.sessionId));
  if (!session) throw new ApiError(404, 'Session not found');

  await Promise.all([
    Report.deleteMany({ sessionId: session._id }),
    IntegrityLog.deleteMany({ sessionId: session._id }),
    RubricScore.deleteMany({ sessionId: session._id }),
    Session.deleteOne({ _id: session._id })
  ]);

  return sendSuccess(res, { deleted: true, sessionId: req.params.sessionId });
});

const getExaminerLiveKitToken = asyncHandler(async (req, res) => {
  const data = await createSessionLiveKitToken({
    sessionId: req.params.sessionId,
    user: req.user,
    role: 'recruiter'
  });
  return sendSuccess(res, data);
});

const saveExaminerNotes = asyncHandler(async (req, res) => {
  const { notes = '' } = req.body;
  const session = await Session.findOne(findSessionQuery(req.params.sessionId));
  if (!session) throw new ApiError(404, 'Session not found');

  if (!session.examinerNotes) session.examinerNotes = [];
  session.examinerNotes.push({
    text: notes,
    writtenBy: req.user._id,
    writtenAt: new Date()
  });
  await session.save();
  return sendSuccess(res, { saved: true, count: session.examinerNotes.length });
});

const rateCandidate = asyncHandler(async (req, res) => {
  const { category, score, comment = '' } = req.body;
  const session = await Session.findOne(findSessionQuery(req.params.sessionId));
  if (!session) throw new ApiError(404, 'Session not found');

  if (!session.examinerRatings) session.examinerRatings = [];
  const existingIdx = session.examinerRatings.findIndex((r) => r.category === category);
  const entry = {
    category,
    score: Number(score),
    comment,
    ratedBy: req.user._id,
    ratedAt: new Date()
  };
  if (existingIdx >= 0) {
    session.examinerRatings[existingIdx] = entry;
  } else {
    session.examinerRatings.push(entry);
  }
  await session.save();
  return sendSuccess(res, { rated: true, ratings: session.examinerRatings });
});

module.exports = {
  getDashboard,
  listInterviews,
  createQuickSession,
  listCandidates,
  recordDecision,
  bulkCandidateAction,
  getSessionForExaminer,
  endSessionByExaminer,
  deleteSession,
  getExaminerLiveKitToken,
  saveExaminerNotes,
  rateCandidate
};
