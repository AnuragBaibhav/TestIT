const profileService = require('../services/profile.service');
const fileUploadService = require('../services/fileUpload.service');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await profileService.updateCandidateProfile(req.user._id, req.body);
  return sendSuccess(res, { user });
});

const uploadResume = asyncHandler(async (req, res) => {
  const resumeData = await fileUploadService.processAndUploadResume(req.file);
  const user = await profileService.attachResumeToUser(req.user._id, resumeData);
  return sendSuccess(res, { resume: user.resume, profileCompleted: user.profileCompleted });
});

const deleteResume = asyncHandler(async (req, res) => {
  const user = await profileService.removeResumeFromUser(req.user._id);
  return sendSuccess(res, { resume: null, profileCompleted: user.profileCompleted });
});

const uploadAvatar = asyncHandler(async (req, res) => {
  const avatarUrl = await fileUploadService.processAndUploadAvatar(req.file);
  const user = await User.findByIdAndUpdate(req.user._id, { avatarUrl }, { new: true });
  return sendSuccess(res, { avatarUrl: user.avatarUrl });
});

module.exports = {
  getProfile,
  updateProfile,
  uploadResume,
  deleteResume,
  uploadAvatar
};
