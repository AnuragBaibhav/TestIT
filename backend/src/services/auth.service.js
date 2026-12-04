const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const env = require('../config/env');
const User = require('../models/User');
const { ApiError } = require('../utils/apiResponse');

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

function signTokens(user) {
  const payload = { sub: user ._id.toString(), role: user.role, email: user.email };
  const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn:
env.JWT_ACCESS_EXPIRES });
  const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn:
env.JWT_REFRESH_EXPIRES });
  return { accessToken, refreshToken };
}

function sanitizeUser(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  return obj;
}

async function registerUser({ name, email, password, role }) {
  const existing = await User .findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    role,
    authProvider: 'local'
  });
  const tokens = signTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

async function loginUser({ email, password, role }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (user.authProvider === 'google' && !user.password) {
    throw new ApiError(400, 'This account uses Google Sign-In. Click "Continue with Google".');
  }
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (role && user.role !== role && user.role !== 'admin') {
    const label = user.role === 'recruiter' ? 'Examiner / Interviewer' : 'Test Taker';
    throw new ApiError(403, `This account is registered as ${label}. Please select the matching role tab.`);
  }
  const tokens = signTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

/**
 * Verifies Google OAuth 2.0 ID token and logs in or creates the user
 */
async function authenticateWithGoogle({ idToken, role = 'candidate' }) {
  let payload;

  if (env.GOOGLE_CLIENT_ID) {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID
    });
    payload = ticket.getPayload();
  } else {
    // Decode JWT payload in local dev if GOOGLE_CLIENT_ID is not yet set
    payload = jwt.decode(idToken);
  }

  if (!payload || !payload.email) {
    throw new ApiError(401, 'Invalid Google authentication token');
  }

  let user = await User.findOne({
    $or: [{ googleId: payload.sub }, { email: payload.email.toLowerCase() }]
  });

  if (!user) {
    user = await User.create({
      name: payload.name || payload.email.split('@')[0],
      email: payload.email.toLowerCase(),
      googleId: payload.sub,
      authProvider: 'google',
      role,
      avatarUrl: payload.picture || ''
    });
  } else if (!user.googleId) {
    user.googleId = payload.sub;
    if (!user.avatarUrl && payload.picture) user.avatarUrl = payload.picture;
    await user.save();
  }

  const tokens = signTokens(user);
  return { user: sanitizeUser(user), ...tokens };
}

async function refreshSessionToken(refreshToken) {
  if (!refreshToken) throw new ApiError(401, 'Missing refresh token');
  try {
    const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.sub);
    if (!user) throw new ApiError(401, 'User not found');
    const tokens = signTokens(user);
    return { user: sanitizeUser(user), ...tokens };
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }
}

module.exports = {
  registerUser,
  loginUser,
  authenticateWithGoogle,
  refreshSessionToken,
  sanitizeUser
};
