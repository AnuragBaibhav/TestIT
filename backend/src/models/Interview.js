const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    recruiterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    duration: { type: Number, enum: [15, 30, 45, 60], default: 30 },
    skills: { type: [String], default: [] },
    difficultyRange: {
      type: [Number],
      default: [2, 4],
      validate: (v) => v.length === 2 && v[0] >= 1 && v[1] <= 5
    },
    questionMix: {
      concepts: { type: Number, default: 40 },
      coding: { type: Number, default: 40 },
      behavioral: { type: Number, default: 20 }
    },
    invites: { type: [String], default: [] },
    integrity: {
      tabMonitoring: { type: Boolean, default: true },
      pasteDetection: { type: Boolean, default: true },
      biasAudit: { type: Boolean, default: true }
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Interview', interviewSchema);
