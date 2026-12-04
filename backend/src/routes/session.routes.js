const express = require('express');
const sessionController = require('../controllers/session.controller');
const reportController = require('../controllers/report.controller');
const { authenticate } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authenticate);

router.post('/practice', sessionController.createPracticeSession);
router.get('/:sessionId/validate', sessionController.validateSession);
router.get('/:sessionId', sessionController.getSession);
router.get('/:sessionId/problems', sessionController.getProblems);
router.post('/:sessionId/problem', sessionController.selectProblem);
router.post('/:sessionId/checkin', sessionController.checkInSession);
router.post('/:sessionId/start', sessionController.startSession);
router.post('/:sessionId/livekit-token', sessionController.getLiveKitToken);
router.post('/:sessionId/repeat-question', sessionController.repeatQuestion);
router.post('/:sessionId/code/run', sessionController.runCode);
router.post('/:sessionId/code/submit', sessionController.submitCode);
router.post('/:sessionId/hint', sessionController.requestHint);
router.post('/:sessionId/integrity', sessionController.logIntegrityEvent);
router.post('/:sessionId/end', sessionController.endSession);
router.get('/:sessionId/report', reportController.getSessionReport);

module.exports = router;
