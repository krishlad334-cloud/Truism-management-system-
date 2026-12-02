import mongoose from 'mongoose';
import {
  EMAIL_REGEX,
  PHONE_DIGITS_REGEX,
  baseSchemaOptions,
} from '../utils/validators.js';

export const USER_ROLES = ['customer', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must be at most 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Email must be a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      default: undefined,
      validate: {
        validator(val) {
          return val === undefined || val === '' || PHONE_DIGITS_REGEX.test(val);
        },
        message: 'Phone must be 7 to 15 digits',
      },
    },
    address: {
      type: String,
      trim: true,
      maxlength: [300, 'Address must be at most 300 characters'],
      default: undefined,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Role must be customer or admin',
      },
      default: 'customer',
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  baseSchemaOptions('users', { hiddenFields: ['passwordHash'] })
);

userSchema.index({ email: 1 }, { unique: true });

export const User = mongoose.models.User || mongoose.model('User', userSchema);
