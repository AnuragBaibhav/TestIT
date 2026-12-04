const express = require('express');
const { handleLiveKitWebhook } = require('../realtime/livekitHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, ApiError } = require('../utils/apiResponse');

const router = express.Router();

router.post(
  '/livekit',
  express.raw({ type: 'application/webhook+json' }),
  asyncHandler(async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) throw new ApiError(401, 'Missing LiveKit Authorization header');
    const event = await handleLiveKitWebhook(req.body.toString(), authHeader);
    return sendSuccess(res, { received: true, event: event?.event });
  })
);

module.exports = router;
