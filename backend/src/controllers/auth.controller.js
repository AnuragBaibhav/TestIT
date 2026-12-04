const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const env = require('../config/env');

function setAuthCookies(res, { accessToken, refreshToken, role }) {
  const isProd = env.NODE_ENV === 'production';
  const baseCookie = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/'
  };

  res.cookie('testit_access_token', accessToken, { ...baseCookie, maxAge: 15 * 60 * 1000 });
  res.cookie('testit_refresh_token', refreshToken, { ...baseCookie, maxAge: 7 * 24 * 60 * 60 * 1000 });
  // Readable cookies used by Next.js Edge Middleware for instant route/role protection
  res.cookie('testit_session', 'active', { ...baseCookie, httpOnly: false, maxAge: 7 * 24 * 60 * 60 * 1000
});
  res.cookie('testit_role', role, { ...baseCookie, httpOnly: false, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  setAuthCookies(res, { ...result, role: result.user.role });
  return sendSuccess(res, { user: result.user, accessToken: result.accessToken }, 201);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  setAuthCookies(res, { ...result, role: result.user.role });
  return sendSuccess(res, { user: result.user, accessToken: result.accessToken });
});

const googleAuth = asyncHandler(async (req, res) => {
  const result = await authService.authenticateWithGoogle(req.body);
  setAuthCookies(res, { ...result, role: result.user.role });
  return sendSuccess(res, { user: result.user, accessToken: result.accessToken });
});

const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.testit_refresh_token || req.body?.refreshToken;
  const result = await authService.refreshSessionToken(token);
  setAuthCookies(res, { ...result, role: result.user.role });
  return sendSuccess(res, { user: result.user, accessToken: result.accessToken });
});

const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('testit_access_token', { path: '/' });
  res.clearCookie('testit_refresh_token', { path: '/' });
  res.clearCookie('testit_session', { path: '/' });
  res.clearCookie('testit_role', { path: '/' });
  return sendSuccess(res, { message: 'Logged out successfully' });
});

module.exports = { register, login, googleAuth, refresh, me, logout };
