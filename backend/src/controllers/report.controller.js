const mongoose = require('mongoose');
const Session = require('../models/Session');
const IntegrityLog = require('../models/IntegrityLog');
const { generateOrGetReport } = require('../services/report.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, ApiError } = require('../utils/apiResponse');

const getSessionReport = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  let session = null;

  if (mongoose.Types.ObjectId.isValid(sessionId)) {
    session = await Session.findById(sessionId).populate('candidateId', 'name email headline skills');
  }
  if (!session) {
    session = await Session.findOne({ roomCode: sessionId }).populate('candidateId', 'name email headline skills');
  }
  if (!session) {
    throw new ApiError(404, 'Interview session not found');
  }

  const isExaminer = req.user.role === 'recruiter' || req.user.role === 'admin';
  if (
    !isExaminer &&
    session.candidateId &&
    String(session.candidateId._id || session.candidateId) !== String(req.user._id)
  ) {
    throw new ApiError(403, 'You do not have permission to view this report');
  }

  const report = await generateOrGetReport(
    session._id,
    session.candidateId?._id || session.candidateId,
    { forceRefresh: true }
  );

  const integrityLogs = isExaminer
    ? await IntegrityLog.find({ sessionId: session._id }).sort({ createdAt: -1 }).limit(50)
    : [];

  const sessionObj = session.toObject();
  if (!isExaminer) {
    delete sessionObj.examinerNotes;
    delete sessionObj.examinerRatings;
  }

  return sendSuccess(res, { report, session: sessionObj, integrityLogs });
});

module.exports = { getSessionReport };
