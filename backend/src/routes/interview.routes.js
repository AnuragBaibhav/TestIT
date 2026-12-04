const express = require('express');
const interviewController = require('../controllers/interview.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { createInterviewSchema } = require('../validators/interview.validator');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorizeRoles(ROLES.RECRUITER, ROLES.ADMIN),
  validate(createInterviewSchema),
  interviewController.createInterview
);
router.get('/:id', interviewController.getInterviewById);
router.post(
  '/:id/invite',
  authorizeRoles(ROLES.RECRUITER, ROLES.ADMIN),
  interviewController.inviteCandidates
);

module.exports = router;
