const mongoose = require('mongoose');

const rubricScoreSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true, index: true },
    questionIndex: { type: Number, required: true },
    agentType: { type: String, enum: ['TECHNICAL', 'BEHAVIORAL', 'CODING'], required: true },
    correctness: { type: Number, min: 0, max: 100, required: true },
    depth: { type: Number, min: 0, max: 100, required: true },
    clarity: { type: Number, min: 0, max: 100, required: true },
    communication: { type: Number, min: 0, max: 100, required: true },
    evidenceQuote: { type: String, default: '' },
    evidenceTimestamp: { type: String, default: '00:00' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('RubricScore', rubricScoreSchema);
