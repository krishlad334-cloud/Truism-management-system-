import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/request.js';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new ApiError(500, 'SERVER_CONFIG_ERROR', 'JWT_SECRET is not properly configured');
  }
  return secret;
}

/**
 * Verify Bearer JWT and load active user document on every protected request.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication token is required');
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication token is required');
  }

  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid or expired authentication token');
  }

  const userId = payload?.sub;
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid authentication token subject');
  }

  const user = await User.findOne({ _id: userId, active: true });
  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'User account is unavailable or inactive');
  }

  req.user = user;
  req.userId = user._id;
  next();
});

/**
 * Authorize access only to users holding one of the allowed roles.
 */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'UNAUTHORIZED', 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'FORBIDDEN', 'You do not have permission to access this resource'));
    }
    return next();
  };
}
