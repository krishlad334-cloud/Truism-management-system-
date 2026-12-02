import mongoose from 'mongoose';
import { baseSchemaOptions } from '../utils/validators.js';

export const REQUEST_TYPES = ['cancel', 'reschedule'];
export const REQUEST_STATUSES = ['pending', 'approved', 'rejected'];

const requestSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'bookingId is required'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    type: {
      type: String,
      required: [true, 'Request type is required'],
      enum: {
        values: REQUEST_TYPES,
        message: 'Request type must be cancel or reschedule',
      },
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
      minlength: [5, 'Reason must be at least 5 characters'],
      maxlength: [500, 'Reason must be at most 500 characters'],
    },
    newDepartureId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      validate: {
        validator(val) {
          if (this.type === 'reschedule') {
            return val !== null && val !== undefined;
          }
          if (this.type === 'cancel') {
            return val === null || val === undefined;
          }
          return true;
        },
        message: 'newDepartureId is required for reschedule and must be null for cancel',
      },
    },
    status: {
      type: String,
      enum: {
        values: REQUEST_STATUSES,
        message: 'Request status must be pending, approved, or rejected',
      },
      default: 'pending',
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: [500, 'Admin note must be at most 500 characters'],
      default: undefined,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  baseSchemaOptions('requests')
);

requestSchema.index({ userId: 1, createdAt: -1 });
requestSchema.index({ type: 1, status: 1 });
requestSchema.index(
  { bookingId: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);

export const Request =
  mongoose.models.Request || mongoose.model('Request', requestSchema);
