const express = require('express');
const recruiterController = require('../controllers/recruiter.controller');
const reportController = require('../controllers/report.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/role.middleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(authenticate, authorizeRoles(ROLES.RECRUITER, ROLES.ADMIN));

router.get('/dashboard', recruiterController.getDashboard);
router.get('/interviews', recruiterController.listInterviews);
router.post('/sessions/quick', recruiterController.createQuickSession);
router.get('/candidates', recruiterController.listCandidates);
router.post('/candidates/bulk', recruiterController.bulkCandidateAction);
router.get('/interviews/:sessionId/report', reportController.getSessionReport);
router.post('/interviews/:id/decision', recruiterController.recordDecision);

router.get('/sessions/:sessionId', recruiterController.getSessionForExaminer);
router.post('/sessions/:sessionId/end', recruiterController.endSessionByExaminer);
router.delete('/sessions/:sessionId', recruiterController.deleteSession);
router.post('/sessions/:sessionId/livekit-token', recruiterController.getExaminerLiveKitToken);
router.post('/sessions/:sessionId/notes', recruiterController.saveExaminerNotes);
router.post('/sessions/:sessionId/rate', recruiterController.rateCandidate);

module.exports = router;
