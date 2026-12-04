const mongoose = require('mongoose');

const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, required: true },
    expected: { type: String, required: true },
    isHidden: { type: Boolean, default: false }
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    prompt: { type: String, required: true },
    category: { type: String, enum: ['concepts', 'coding', 'behavioral'], required: true, index: true },
    difficulty: { type: Number, min: 1, max: 5, default: 3, index: true },
    skills: { type: [String], index: true },
    starterCode: {
      javascript: { type: String, default: '' },
      python: { type: String, default: '' },
      java: { type: String, default: '' }
    },
    constraints: { type: [String], default: [] },
    testCases: { type: [testCaseSchema], default: [] },
    hints: { type: [String], default: [] },
    embedding: { type: [Number], default: [] } // 768-dim vector for MongoDB Atlas Vector Search
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', questionSchema);
