const Interview = require('../models/Interview');
const Session = require('../models/Session');

async function createInterview(recruiterId, data) {
  return Interview.create({ ...data, recruiterId });
}

async function listRecruiterInterviews(recruiterId) {
  return Interview.find({ recruiterId }).sort({ createdAt: -1 });
}

async function getCandidateDashboardData(user) {
  const sessions = await Session.find({ candidateId: user._id }).sort({ createdAt: -1 }).limit(10);
  return {
    profile: user,
    sessions
  };
}

module.exports = {
  createInterview,
  listRecruiterInterviews,
  getCandidateDashboardData
};
