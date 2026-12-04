const multer = require('multer');
const { ApiError } = require('../utils/apiResponse');

const storage = multer.memoryStorage();

const uploadResumeMiddleware = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB cap
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf' || !file.originalname.toLowerCase().endsWith('.pdf')) {
      return cb(new ApiError(400, 'Only PDF files (max 5 MB) are allowed'));
    }
    cb(null, true);
  }
}).single('resume');

function verifyPdfMagicBytes(req, _res, next) {
  if (!req.file) {
    return next(new ApiError(400, 'Resume PDF file is required'));
  }
  const magic = req.file.buffer.subarray(0, 5).toString('utf-8');
  if (magic !== '%PDF-') {
    return next(new ApiError(400, 'Invalid PDF binary signature'));
  }
  next();
}

const uploadAvatarMiddleware = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB cap
  fileFilter: (_req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return cb(new ApiError(400, 'Avatar must be PNG, JPEG, or WebP under 2 MB'));
    }
    cb(null, true);
  }
}).single('avatar');

module.exports = { uploadResumeMiddleware, verifyPdfMagicBytes, uploadAvatarMiddleware };
