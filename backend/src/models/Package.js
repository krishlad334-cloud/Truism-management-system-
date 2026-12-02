import mongoose from 'mongoose';
import {
  SLUG_REGEX,
  baseSchemaOptions,
  isInteger,
  isValidDateOnly,
  isValidImageUrl,
} from '../utils/validators.js';

export const itineraryItemSchema = new mongoose.Schema(
  {
    day: {
      type: Number,
      required: [true, 'Itinerary day is required'],
      min: [1, 'Itinerary day must be at least 1'],
      max: [30, 'Itinerary day must be at most 30'],
      validate: {
        validator: isInteger,
        message: 'Itinerary day must be an integer',
      },
    },
    stops: {
      type: [String],
      required: true,
      default: [],
    },
    description: {
      type: String,
      required: [true, 'Itinerary description is required'],
      trim: true,
      maxlength: [2000, 'Itinerary description must be at most 2000 characters'],
    },
  },
  { _id: false }
);

export const departureSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: [true, 'Departure date is required'],
      trim: true,
      validate: {
        validator: isValidDateOnly,
        message: 'Departure date must be a valid YYYY-MM-DD date',
      },
    },
    capacity: {
      type: Number,
      required: [true, 'Departure capacity is required'],
      min: [1, 'Departure capacity must be positive'],
      max: [60, 'Departure capacity must be at most 60'],
      validate: {
        validator: isInteger,
        message: 'Departure capacity must be an integer',
      },
    },
    bookedSeats: {
      type: Number,
      default: 0,
      min: [0, 'Booked seats cannot be negative'],
      validate: [
        {
          validator: isInteger,
          message: 'Booked seats must be an integer',
        },
        {
          validator(val) {
            return typeof this.capacity !== 'number' || val <= this.capacity;
          },
          message: 'Booked seats cannot exceed departure capacity',
        },
      ],
    },
  },
  { _id: true }
);

const packageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Package title is required'],
      trim: true,
      minlength: [3, 'Package title must be at least 3 characters'],
      maxlength: [120, 'Package title must be at most 120 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      trim: true,
      lowercase: true,
      match: [SLUG_REGEX, 'Slug must use lowercase letters, numbers, and hyphens'],
    },
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: [true, 'destinationId is required'],
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: [true, 'vehicleId is required'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [3000, 'Description must be at most 3000 characters'],
    },
    imageUrl: {
      type: String,
      required: [true, 'Image URL is required'],
      trim: true,
      validate: {
        validator: isValidImageUrl,
        message: 'imageUrl must be an HTTPS URL or local asset path',
      },
    },
    days: {
      type: Number,
      required: [true, 'Days is required'],
      min: [1, 'Days must be at least 1'],
      max: [30, 'Days must be at most 30'],
      validate: {
        validator: isInteger,
        message: 'Days must be an integer',
      },
    },
    nights: {
      type: Number,
      required: [true, 'Nights is required'],
      min: [0, 'Nights cannot be negative'],
      validate: [
        {
          validator: isInteger,
          message: 'Nights must be an integer',
        },
        {
          validator(val) {
            return typeof this.days !== 'number' || val <= this.days - 1;
          },
          message: 'Nights must be between 0 and days - 1',
        },
      ],
    },
    pricePaise: {
      type: Number,
      required: [true, 'pricePaise is required'],
      min: [1, 'pricePaise must be a positive integer'],
      validate: {
        validator: isInteger,
        message: 'pricePaise must be an integer',
      },
    },
    pickupPoints: {
      type: [String],
      required: [true, 'At least one pickup point is required'],
      validate: {
        validator(val) {
          return (
            Array.isArray(val) &&
            val.length >= 1 &&
            val.every((item) => typeof item === 'string' && item.trim().length > 0)
          );
        },
        message: 'At least one non-empty pickup point is required',
      },
    },
    facilities: {
      type: [String],
      default: [],
    },
    itinerary: {
      type: [itineraryItemSchema],
      default: [],
      validate: {
        validator(items) {
          if (!Array.isArray(items)) return false;
          const seen = new Set();
          for (const item of items) {
            if (typeof this.days === 'number' && (item.day < 1 || item.day > this.days)) {
              return false;
            }
            if (seen.has(item.day)) {
              return false;
            }
            seen.add(item.day);
          }
          return true;
        },
        message: 'Itinerary days must be unique and within 1..days',
      },
    },
    departures: {
      type: [departureSchema],
      default: [],
      validate: {
        validator(items) {
          if (!Array.isArray(items)) return false;
          const seen = new Set();
          for (const item of items) {
            if (seen.has(item.date)) {
              return false;
            }
            seen.add(item.date);
          }
          return true;
        },
        message: 'Departure dates within a package must be unique',
      },
    },
    active: {
      type: Boolean,
      default: false,
    },
  },
  baseSchemaOptions('packages')
);

packageSchema.index({ slug: 1 }, { unique: true });
packageSchema.index({ destinationId: 1, active: 1 });

export const Package =
  mongoose.models.Package || mongoose.model('Package', packageSchema);
