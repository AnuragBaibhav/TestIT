const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, select: false },
    googleId: { type: String, index: true, sparse: true },
    authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
    role: {
      type: String,
      enum: [ROLES.CANDIDATE, ROLES.RECRUITER, ROLES.ADMIN],
      default: ROLES.CANDIDATE
    },
    headline: { type: String, default: '', maxlength: 140 },
    bio: { type: String, default: '', maxlength: 300 },
    skills: { type: [String], default: [] },
    avatarUrl: { type: String, default: '' },
    resume: {
      url: { type: String, default: '' },
      fileName: { type: String, default: '' },
      size: { type: Number, default: 0 },
      extractedText: { type: String, default: '', select: false },
      embedding: { type: [Number], default: undefined, select: false },
      uploadedAt: { type: Date }
    },
    links: {
      linkedin: { type: String, default: '' },
      github: { type: String, default: '' },
      portfolio: { type: String, default: '' },
      leetcode: { type: String, default: '' },
      other: { type: String, default: '' }
    },
    profileCompleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
