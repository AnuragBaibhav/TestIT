const express = require('express');
const { authenticate } = require('../middlewares/auth.middleware');
const interviewService = require('../services/interview.service');
const Session = require('../models/Session');
const Report = require('../models/Report');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { computeMeetMeta } = require('../utils/sessionHelpers');

const router = express.Router();

router.use(authenticate);

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const data = await interviewService.getCandidateDashboardData(req.user);
    return sendSuccess(res, data);
  })
);

router.get(
  '/dashboard/summary',
  asyncHandler(async (req, res) => {
    const [sessions, reports] = await Promise.all([
      Session.find({
        $or: [
          { candidateId: req.user._id },
          { invitedCandidateEmail: req.user.email }
        ]
      })
        .sort({ scheduledAt: -1, createdAt: -1 })
        .limit(50),
      Report.find({ candidateId: req.user._id }).sort({ createdAt: -1 }).limit(20)
    ]);

    const sessionById = new Map(sessions.map((s) => [String(s._id), s]));
    const reportBySessionId = new Map(reports.map((r) => [String(r.sessionId), r]));

    const meets = sessions.map((s) => {
      const meta = computeMeetMeta(s);
      const rep = reportBySessionId.get(String(s._id));
      return {
        id: s.roomCode || String(s._id),
        sessionId: String(s._id),
        title: s.roleTitle || 'Technical Interview',
        status: s.status,
        meetBucket: meta.meetBucket,
        attendance: meta.attendance,
        wasPresent: meta.wasPresent,
        scheduledAt: meta.scheduledAt,
        startedAt: s.startedAt || null,
        endedAt: s.endedAt || null,
        durationMinutes: s.durationMinutes || 30,
        rounds: 3,
        questionCount: s.totalQuestions || 8,
        mode: s.mode === 'coding' ? 'Coding + Video' : 'Voice + Video',
        score: rep?.overallScore ?? null,
        decision: s.recruiterDecision?.decision || rep?.recommendation || 'Pending'
      };
    });

    const bucketWeight = { live: 0, upcoming: 1, past: 2 };
    meets.sort((a, b) => {
      const wa = bucketWeight[a.meetBucket] ?? 2;
      const wb = bucketWeight[b.meetBucket] ?? 2;
      if (wa !== wb) return wa - wb;
      const ta = new Date(a.scheduledAt || 0).getTime();
      const tb = new Date(b.scheduledAt || 0).getTime();
      return a.meetBucket === 'upcoming' ? ta - tb : tb - ta;
    });

    const nextInterview =
      meets.find((m) => m.meetBucket === 'live') ||
      meets.find((m) => m.meetBucket === 'upcoming') ||
      null;

    const checks = [
      req.user.name,
      req.user.headline,
      req.user.bio,
      req.user.skills?.length,
      req.user.resume?.fileName,
      req.user.links?.linkedin,
      req.user.links?.github
    ];
    const profileCompleteness = Math.round((checks.filter(Boolean).length / checks.length) * 100);

    return sendSuccess(res, {
      profileCompleteness,
      nextInterview,
      meets,
      recentResults: reports.map((r) => {
        const s = sessionById.get(String(r.sessionId));
        return {
          id: s?.roomCode || String(r.sessionId),
          sessionId: String(r.sessionId),
          title: s?.roleTitle || 'Technical Interview',
          round: r.recommendation || 'Completed',
          score: r.overallScore,
          createdAt: r.createdAt
        };
      }),
      sessions: meets
    });
  })
);

module.exports = router;
