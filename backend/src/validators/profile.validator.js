const Joi = require('joi');

const URL_PATTERNS = {
  linkedin: /^https?:\/\/(www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+\/?$/i,
  github: /^https?:\/\/(www\.)?github\.com\/[a-zA-Z0-9_-]+\/?$/i,
  leetcode: /^https?:\/\/(www\.)?leetcode\.com\/(u\/)?[a-zA-Z0-9_-]+\/?$/i,
  portfolio: /^https?:\/\/([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/i
};

const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  headline: Joi.string().allow('').max(140).required(),
  bio: Joi.string().allow('').max(300).optional(),
  skills: Joi.array().items(Joi.string().trim().max(40)).max(25).default([]),
  links: Joi.object({
    linkedin: Joi.string().allow('').pattern(URL_PATTERNS.linkedin).optional(),
    github: Joi.string().allow('').pattern(URL_PATTERNS.github).optional(),
    portfolio: Joi.string().allow('').pattern(URL_PATTERNS.portfolio).optional(),
    leetcode: Joi.string().allow('').pattern(URL_PATTERNS.leetcode).optional(),
    other: Joi.string().allow('').optional()
  }).default({})
});

module.exports = { updateProfileSchema, URL_PATTERNS };
