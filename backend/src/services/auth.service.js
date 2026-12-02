import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../middleware/auth.js';
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';

const BCRYPT_ROUNDS = 12;

function signAuthToken(user) {
  return jwt.sign(
    { role: user.role },
    getJwtSecret(),
    {
      subject: user._id.toString(),
      expiresIn: '1h',
    }
  );
}

/**
 * Register a new customer account (role is always forced to customer).
 */
export async function registerCustomer({ name, email, password, phone }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'CONFLICT', 'Email address is already registered', {
      email: 'Email is already in use',
    });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    phone: phone ? phone.trim() : undefined,
    role: 'customer',
    active: true,
  });

  const safeUser = user.toJSON();
  const token = signAuthToken(user);
  return { user: safeUser, token };
}

/**
 * Authenticate an active user by email and password.
 */
export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !user.active) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const safeUser = user.toJSON();
  const token = signAuthToken(user);
  return { user: safeUser, token };
}

/**
 * Update whitelisted profile fields for the authenticated user.
 */
export async function updateProfile(userId, payload) {
  const updates = {};
  const unsets = {};

  if (payload.name !== undefined) {
    updates.name = payload.name.trim();
  }
  if (payload.phone !== undefined) {
    const trimmed = payload.phone.trim();
    if (trimmed === '') {
      unsets.phone = '';
    } else {
      updates.phone = trimmed;
    }
  }
  if (payload.address !== undefined) {
    const trimmed = payload.address.trim();
    if (trimmed === '') {
      unsets.address = '';
    } else {
      updates.address = trimmed;
    }
  }

  const updateDoc = {};
  if (Object.keys(updates).length > 0) updateDoc.$set = updates;
  if (Object.keys(unsets).length > 0) updateDoc.$unset = unsets;

  if (Object.keys(updateDoc).length === 0) {
    const current = await User.findById(userId);
    return current.toJSON();
  }

  const updated = await User.findOneAndUpdate(
    { _id: userId, active: true },
    updateDoc,
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }
  return updated.toJSON();
}

/**
 * Verify current password and hash new password for the authenticated user.
 */
export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findOne({ _id: userId, active: true }).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError(400, 'INVALID_PASSWORD', 'Current password is incorrect', {
      currentPassword: 'Current password is incorrect',
    });
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();

  return { message: 'Password updated successfully' };
}
