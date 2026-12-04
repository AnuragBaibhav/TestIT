const mongoose = require('mongoose');
const { SESSION_STATUS, ROUNDS } = require('../utils/constants');

const transcriptEntrySchema = new mongoose.Schema(
  {
    speaker: { type: String, enum: ['ai', 'candidate', 'examiner'], required: true },
    agent: { type: String, default: 'ORCHESTRATOR' },
    text: { type: String, required: true },
    timestamp: { type: String, required: true }
  },
  { _id: true, timestamps: true }
);

const sessionSchema = new mongoose.Schema(
  {
    roomCode: { type: String, index: true, sparse: true },
    interviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Interview', index: true },
    candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    examinerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    invitedCandidateEmail: { type: String, default: '' },
    roleTitle: { type: String, default: 'Full-Stack Developer' },
    durationMinutes: { type: Number, default: 30 },
    status: {
      type: String,
      enum: Object.values(SESSION_STATUS),
      default: SESSION_STATUS.SCHEDULED,
      index: true
    },
    currentRound: { type: String, default: ROUNDS.TECHNICAL },
    mode: { type: String, enum: ['voice', 'coding'], default: 'coding' },
    questionIndex: { type: Number, default: 1 },
    totalQuestions: { type: Number, default: 8 },
    currentQuestion: { type: String, default: 'Explain how you would design a rate limiter for a public API.' },
    currentProblemId: { type: String, default: 'two-sum' },
    currentCodingQuestionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
    latestCode: {
      language: { type: String, default: 'javascript' },
      code: { type: String, default: '' },
      updatedAt: { type: Date }
    },
    checkIn: {
      micOk: { type: Boolean, default: false },
      latencyMs: { type: Number, default: 0 },
      consent: { type: Boolean, default: false },
      checkedInAt: { type: Date }
    },
    transcript: { type: [transcriptEntrySchema], default: [] },
    chatHistory: [
      {
        id: String,
        sender: { type: String, enum: ['candidate', 'examiner', 'system'], default: 'candidate' },
        senderName: { type: String, default: '' },
        text: { type: String, required: true },
        time: { type: String, default: '' }
      }
    ],
    codeSubmissions: [
      {
        problemId: String,
        language: String,
        code: String,
        passedCount: Number,
        totalCount: Number,
        submittedAt: Date
      }
    ],
    examinerNotes: [
      {
        text: { type: String, default: '' },
        writtenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        writtenAt: { type: Date, default: Date.now }
      }
    ],
    examinerRatings: [
      {
        category: { type: String, required: true },
        score: { type: Number, min: 1, max: 10, required: true },
        comment: { type: String, default: '' },
        ratedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        ratedAt: { type: Date, default: Date.now }
      }
    ],
    startedAt: { type: Date },
    scheduledAt: { type: Date },
    endedAt: { type: Date },
    candidateJoinedAt: { type: Date },
    examinerJoinedAt: { type: Date },
    recruiterDecision: {
      decision: { type: String, default: 'Pending' },
      decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      decidedAt: { type: Date }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Session', sessionSchema);
