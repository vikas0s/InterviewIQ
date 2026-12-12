import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { verifyFirebaseIdToken, isGmailAddress } from '../config/firebaseAdmin.js';

const generateToken = (userId) => {
  return jwt.sign({ userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
};

const getCookieOptions = () => {
  const isProduction = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  };
};

const register = async ({ name, email, password }) => {
  if (!isGmailAddress(email)) {
    throw ApiError.badRequest('Only Gmail accounts (@gmail.com) are allowed to create an account');
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    passwordHash: password, // Pre-save hook will hash it
    isEmailVerified: false,
  });

  const token = generateToken(user._id);
  const userData = user.toJSON();

  return { user: userData, token, cookieOptions: getCookieOptions() };
};

const firebaseAuth = async ({ idToken, name: customName }) => {
  const verified = await verifyFirebaseIdToken(idToken);
  const { email, uid, name, picture } = verified;

  let user = await User.findOne({ email });

  if (!user) {
    // Brand new user registration via verified Gmail
    user = await User.create({
      name: customName?.trim() || name || email.split('@')[0],
      email,
      firebaseUid: uid,
      isEmailVerified: true,
      avatarUrl: picture || '',
    });
  } else {
    // Existing user logging in with verified Gmail
    let updated = false;
    if (!user.firebaseUid) {
      user.firebaseUid = uid;
      updated = true;
    }
    if (!user.isEmailVerified) {
      user.isEmailVerified = true;
      updated = true;
    }
    if (picture && !user.avatarUrl) {
      user.avatarUrl = picture;
      updated = true;
    }
    if (updated) {
      await user.save();
    }
  }

  const token = generateToken(user._id);
  const userData = user.toJSON();

  return { user: userData, token, cookieOptions: getCookieOptions() };
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const token = generateToken(user._id);
  const userData = user.toJSON();

  return { user: userData, token, cookieOptions: getCookieOptions() };
};

const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw ApiError.unauthorized('Current password is incorrect');
  }

  user.passwordHash = newPassword; // Pre-save hook will hash it
  await user.save();

  return { message: 'Password changed successfully' };
};

const getClearCookieOptions = () => {
  const isProduction = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    path: '/',
  };
};

export default {
  register,
  login,
  firebaseAuth,
  changePassword,
  generateToken,
  getCookieOptions,
  getClearCookieOptions,
};
