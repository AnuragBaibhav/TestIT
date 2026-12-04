const express = require('express');
const profileController = require('../controllers/profile.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  uploadResumeMiddleware,
  verifyPdfMagicBytes,
  uploadAvatarMiddleware
} = require('../middlewares/upload.middleware');
const { updateProfileSchema } = require('../validators/profile.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', profileController.getProfile);
router.put('/', validate(updateProfileSchema), profileController.updateProfile);
router.post('/resume', uploadResumeMiddleware, verifyPdfMagicBytes,
profileController.uploadResume);
router.delete('/resume', profileController.deleteResume);
router.post('/avatar', uploadAvatarMiddleware, profileController.uploadAvatar);

module.exports = router;
