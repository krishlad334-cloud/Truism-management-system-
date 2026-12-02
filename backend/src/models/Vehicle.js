import mongoose from 'mongoose';
import {
  baseSchemaOptions,
  isInteger,
  isValidImageUrl,
} from '../utils/validators.js';

export const VEHICLE_TYPES = ['bus', 'car', 'tempo'];

const vehicleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Vehicle name is required'],
      trim: true,
      minlength: [2, 'Vehicle name must be at least 2 characters'],
      maxlength: [120, 'Vehicle name must be at most 120 characters'],
    },
    type: {
      type: String,
      required: [true, 'Vehicle type is required'],
      enum: {
        values: VEHICLE_TYPES,
        message: 'Vehicle type must be bus, car, or tempo',
      },
    },
    registrationNo: {
      type: String,
      required: [true, 'Registration number is required'],
      trim: true,
      uppercase: true,
      minlength: [3, 'Registration number must be at least 3 characters'],
      maxlength: [30, 'Registration number must be at most 30 characters'],
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [60, 'Capacity must be at most 60'],
      validate: {
        validator: isInteger,
        message: 'Capacity must be an integer',
      },
    },
    driverName: {
      type: String,
      required: [true, 'Driver name is required'],
      trim: true,
      minlength: [2, 'Driver name must be at least 2 characters'],
      maxlength: [80, 'Driver name must be at most 80 characters'],
    },
    driverPhone: {
      type: String,
      trim: true,
      default: undefined,
      validate: {
        validator(val) {
          return val === undefined || val === '' || /^[+\d\s-]{7,20}$/.test(val);
        },
        message: 'Driver phone must be a valid demo phone value',
      },
    },
    imageUrl: {
      type: String,
      trim: true,
      default: undefined,
      validate: {
        validator(val) {
          return val === undefined || val === '' || isValidImageUrl(val);
        },
        message: 'imageUrl must be an HTTPS URL or local asset path',
      },
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  baseSchemaOptions('vehicles')
);

vehicleSchema.index({ registrationNo: 1 }, { unique: true });

export const Vehicle =
  mongoose.models.Vehicle || mongoose.model('Vehicle', vehicleSchema);
