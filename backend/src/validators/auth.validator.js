const Joi = require('joi');
const { ROLES } = require('../utils/constants');

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(128).required(),
  role: Joi.string().valid(ROLES.CANDIDATE, ROLES.RECRUITER).default(ROLES.CANDIDATE)
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  role: Joi.string().valid(ROLES.CANDIDATE, ROLES.RECRUITER).optional(),
  rememberMe: Joi.boolean().default(true)
});

const googleAuthSchema = Joi.object({
  idToken: Joi.string().required(),
  role: Joi.string().valid(ROLES.CANDIDATE, ROLES.RECRUITER).default(ROLES.CANDIDATE)
});

module.exports = { registerSchema, loginSchema, googleAuthSchema };
