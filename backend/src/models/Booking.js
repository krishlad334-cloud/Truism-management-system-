import mongoose from 'mongoose';
import {
  EMAIL_REGEX,
  PHONE_DIGITS_REGEX,
  baseSchemaOptions,
  isInteger,
  isValidDateOnly,
} from '../utils/validators.js';

export const BOOKING_STATUSES = ['confirmed', 'cancelled', 'completed'];

export const travellerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Traveller name is required'],
      trim: true,
      minlength: [2, 'Traveller name must be at least 2 characters'],
      maxlength: [80, 'Traveller name must be at most 80 characters'],
    },
    age: {
      type: Number,
      required: [true, 'Traveller age is required'],
      min: [0, 'Traveller age must be between 0 and 120'],
      max: [120, 'Traveller age must be between 0 and 120'],
      validate: {
        validator: isInteger,
        message: 'Traveller age must be an integer',
      },
    },
  },
  { _id: false }
);

export const packageSnapshotSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    destinationName: { type: String, required: true, trim: true },
    vehicleName: { type: String, required: true, trim: true },
    days: {
      type: Number,
      required: true,
      min: 1,
      max: 30,
      validate: { validator: isInteger, message: 'days must be an integer' },
    },
    nights: {
      type: Number,
      required: true,
      min: 0,
      max: 29,
      validate: { validator: isInteger, message: 'nights must be an integer' },
    },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: [true, 'bookingCode is required'],
      trim: true,
      uppercase: true,
      match: [/^TN-[A-Z0-9-]+$/, 'bookingCode must start with TN-'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      required: [true, 'packageId is required'],
    },
    departureId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'departureId is required'],
    },
    travelDate: {
      type: String,
      required: [true, 'travelDate is required'],
      trim: true,
      validate: {
        validator: isValidDateOnly,
        message: 'travelDate must be a valid YYYY-MM-DD date',
      },
    },
    travellers: {
      type: [travellerSchema],
      required: [true, 'At least one traveller is required'],
      validate: {
        validator(val) {
          return Array.isArray(val) && val.length >= 1 && val.length <= 10;
        },
        message: 'Bookings must contain between 1 and 10 travellers',
      },
    },
    contactName: {
      type: String,
      required: [true, 'Contact name is required'],
      trim: true,
      minlength: [2, 'Contact name must be at least 2 characters'],
      maxlength: [80, 'Contact name must be at most 80 characters'],
    },
    contactEmail: {
      type: String,
      required: [true, 'Contact email is required'],
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Contact email must be valid'],
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
      match: [PHONE_DIGITS_REGEX, 'Contact phone must be 7 to 15 digits'],
    },
    pickupPoint: {
      type: String,
      required: [true, 'Pickup point is required'],
      trim: true,
    },
    unitPricePaise: {
      type: Number,
      required: [true, 'unitPricePaise is required'],
      min: [1, 'unitPricePaise must be a positive integer'],
      validate: {
        validator: isInteger,
        message: 'unitPricePaise must be an integer',
      },
    },
    totalPaise: {
      type: Number,
      required: [true, 'totalPaise is required'],
      min: [1, 'totalPaise must be a positive integer'],
      validate: [
        {
          validator: isInteger,
          message: 'totalPaise must be an integer',
        },
        {
          validator(val) {
            if (
              typeof this.unitPricePaise !== 'number' ||
              !Array.isArray(this.travellers)
            ) {
              return true;
            }
            return val === this.unitPricePaise * this.travellers.length;
          },
          message: 'totalPaise must equal unitPricePaise * traveller count',
        },
      ],
    },
    packageSnapshot: {
      type: packageSnapshotSchema,
      required: [true, 'packageSnapshot is required'],
    },
    status: {
      type: String,
      enum: {
        values: BOOKING_STATUSES,
        message: 'Status must be confirmed, cancelled, or completed',
      },
      default: 'confirmed',
    },
    checkoutKey: {
      type: String,
      required: [true, 'checkoutKey is required'],
      trim: true,
    },
    revision: {
      type: Number,
      default: 1,
      min: [1, 'revision must be at least 1'],
      validate: {
        validator: isInteger,
        message: 'revision must be an integer',
      },
    },
  },
  baseSchemaOptions('bookings')
);

bookingSchema.index({ bookingCode: 1 }, { unique: true });
bookingSchema.index({ userId: 1, checkoutKey: 1 }, { unique: true });
bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ packageId: 1, departureId: 1 });

export const Booking =
  mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
