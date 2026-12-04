const Joi = require('joi');

const createInterviewSchema = Joi.object({
  title: Joi.string().min(3).max(160).required(),
  role: Joi.string().min(2).max(120).required(),
  duration: Joi.number().valid(15, 30, 45, 60).default(30),
  skills: Joi.array().items(Joi.string()).min(1).required(),
  difficultyRange: Joi.array().items(Joi.number().min(1).max(5)).length(2).default([2, 4]),
  questionMix: Joi.object({
    concepts: Joi.number().min(0).max(100).required(),
    coding: Joi.number().min(0).max(100).required(),
    behavioral: Joi.number().min(0).max(100).required()
  }).required(),
  invites: Joi.array().items(Joi.string().email()).default([]),
  integrity: Joi.object({
    tabMonitoring: Joi.boolean().default(true),
    pasteDetection: Joi.boolean().default(true),
    biasAudit: Joi.boolean().default(true)
  }).default()
});

module.exports = { createInterviewSchema };
