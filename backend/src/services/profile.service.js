const User = require('../models/User');
const { URL_PATTERNS } = require('../validators/profile.validator');

function isProfileComplete(user) {
  const hasName = Boolean(user.name?.trim());
  const hasHeadline = Boolean(user.headline?.trim());
  const hasSkills = Array.isArray(user.skills) && user.skills.length >= 1;
  const links = user.links || {};
  const validLinksCount = Object.entries(links).filter(
    ([key, val]) => val && URL_PATTERNS[key] && URL_PATTERNS[key].test(val)
  ).length;
  const hasResume = Boolean(user.resume?.url || user .resume?.fileName);
  return hasName && hasHeadline && hasSkills && validLinksCount >= 2 && hasResume;
}

async function updateCandidateProfile(userId, payload) {
  const user = await User.findById(userId);
  user.name = payload.name;
  user.headline = payload.headline;
  if (payload.bio !== undefined) user.bio = payload.bio;
  if (payload.skills !== undefined) user.skills = payload.skills;
  if (payload.links !== undefined) user.links = { ...user.links, ...payload.links };

  user.profileCompleted = isProfileComplete(user);
  await user.save();
  return user;
}

async function attachResumeToUser(userId, resumeData) {
  const user = await User.findById(userId);
  user.resume = resumeData;
  user.profileCompleted = isProfileComplete(user);
  await user.save();
  return user;
}

async function removeResumeFromUser(userId) {
  const user = await User.findById(userId);
  user.resume = { url: '', fileName: '', size: 0, uploadedAt: null };
  user.profileCompleted = false;
  await user.save();
  return user;
}

module.exports = {
  isProfileComplete,
  updateCandidateProfile,
  attachResumeToUser,
  removeResumeFromUser
};
