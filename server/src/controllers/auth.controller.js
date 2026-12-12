import authService from '../services/auth.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const { user, token, cookieOptions } = await authService.register(req.validatedBody);
  res.cookie('token', token, cookieOptions);
  ApiResponse.created(user, 'Account created successfully').send(res);
});

export const login = asyncHandler(async (req, res) => {
  const { user, token, cookieOptions } = await authService.login(req.validatedBody);
  res.cookie('token', token, cookieOptions);
  ApiResponse.success(user, 'Logged in successfully').send(res);
});

export const firebaseAuth = asyncHandler(async (req, res) => {
  const { user, token, cookieOptions } = await authService.firebaseAuth(req.validatedBody);
  res.cookie('token', token, cookieOptions);
  ApiResponse.success(user, 'Authenticated successfully with verified Gmail').send(res);
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', authService.getClearCookieOptions());
  ApiResponse.success(null, 'Logged out successfully').send(res);
});

export const getMe = asyncHandler(async (req, res) => {
  ApiResponse.success(req.user, 'User profile retrieved').send(res);
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.validatedBody;
  await authService.changePassword(req.user._id, currentPassword, newPassword);
  ApiResponse.success(null, 'Password changed successfully').send(res);
});
