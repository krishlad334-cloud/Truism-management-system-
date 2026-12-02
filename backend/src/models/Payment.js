import mongoose from 'mongoose';
import { baseSchemaOptions, isInteger } from '../utils/validators.js';

export const PAYMENT_METHODS = ['upi', 'card', 'cash'];
export const PAYMENT_STATUSES = ['paid', 'refunded'];

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'bookingId is required'],
    },
    method: {
      type: String,
      required: [true, 'Payment method is required'],
      enum: {
        values: PAYMENT_METHODS,
        message: 'Payment method must be upi, card, or cash',
      },
    },
    amountPaise: {
      type: Number,
      required: [true, 'amountPaise is required'],
      min: [1, 'amountPaise must be a positive integer'],
      validate: {
        validator: isInteger,
        message: 'amountPaise must be an integer',
      },
    },
    status: {
      type: String,
      enum: {
        values: PAYMENT_STATUSES,
        message: 'Payment status must be paid or refunded',
      },
      default: 'paid',
    },
    reference: {
      type: String,
      required: [true, 'Payment reference is required'],
      trim: true,
      match: [/^DEMO-[A-Za-z0-9-]+$/, 'Payment reference must start with DEMO-'],
    },
    isDemo: {
      type: Boolean,
      required: [true, 'isDemo is required'],
      default: true,
      validate: {
        validator(val) {
          return val === true;
        },
        message: 'isDemo must be true for simulated payments',
      },
    },
    paidAt: {
      type: Date,
      required: [true, 'paidAt is required'],
    },
    refundedAt: {
      type: Date,
      default: null,
    },
  },
  baseSchemaOptions('payments')
);

paymentSchema.index({ bookingId: 1 }, { unique: true });
paymentSchema.index({ reference: 1 }, { unique: true });

export const Payment =
  mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
