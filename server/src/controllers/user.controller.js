import User from '../models/User.js';
import InterviewSession from '../models/InterviewSession.js';
import InterviewQuestion from '../models/InterviewQuestion.js';
import AnswerEvaluation from '../models/AnswerEvaluation.js';
import authService from '../services/auth.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  ApiResponse.success(req.user, 'Profile retrieved').send(res);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'targetRole', 'experienceLevel', 'skills', 'preferences'];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  ApiResponse.success(user, 'Profile updated').send(res);
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Delete all user data
  const sessions = await InterviewSession.find({ userId }).select('_id');
  const sessionIds = sessions.map((s) => s._id);

  await Promise.all([
    AnswerEvaluation.deleteMany({ userId }),
    InterviewQuestion.deleteMany({ sessionId: { $in: sessionIds } }),
    InterviewSession.deleteMany({ userId }),
    User.findByIdAndDelete(userId),
  ]);

  res.clearCookie('token', authService.getClearCookieOptions());
  ApiResponse.success(null, 'Account deleted successfully').send(res);
});
