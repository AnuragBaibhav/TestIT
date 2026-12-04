const interviewService = require('../services/interview.service');
const Interview = require('../models/Interview');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, ApiError } = require('../utils/apiResponse');

const createInterview = asyncHandler(async (req, res) => {
  const interview = await interviewService.createInterview(req.user._id, req.body);
  return sendSuccess(res, { interview }, 201);
});

const getInterviewById = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id);
  if (!interview) throw new ApiError(404, 'Interview not found');
  return sendSuccess(res, { interview });
});

const inviteCandidates = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id);
  if (!interview) throw new ApiError(404, 'Interview not found');
  const emails = Array.isArray(req.body.emails) ? req.body.emails : [];
  interview.invites = Array.from(new Set([...interview.invites, ...emails]));
  await interview.save();
  return sendSuccess(res, { invites: interview.invites });
});

module.exports = { createInterview, getInterviewById, inviteCandidates };
