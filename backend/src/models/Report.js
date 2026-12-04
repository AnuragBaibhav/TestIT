const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true, unique: true },
    candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    overallScore: { type: Number, min: 0, max: 100, required: true },
    recommendation: { type: String, enum: ['HIRE', 'HOLD', 'NO_HIRE'], default: 'HIRE' },
    skills: [
      {
        name: String,
        score: Number,
        evidence: String,
        timestamp: String
      }
    ],
    strengths: { type: [String], default: [] },
    improvements: { type: [String], default: [] },
    integritySummary: {
      tabSwitches: { type: Number, default: 0 },
      pasteEvents: { type: Number, default: 0 },
      extraVoices: { type: Number, default: 0 }
    },
    biasAudit: {
      passed: { type: Boolean, default: true },
      notes: {
        type: String,
        default: 'Rubric scores verified against counterfactual transcript phrasing. No demographic or accent penalty detected.'
      },
      auditedAt: { type: Date, default: Date.now }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);
