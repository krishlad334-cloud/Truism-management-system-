import mongoose from 'mongoose';
import {
  SLUG_REGEX,
  baseSchemaOptions,
  isValidImageUrl,
} from '../utils/validators.js';

const destinationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Destination name is required'],
      trim: true,
      minlength: [2, 'Destination name must be at least 2 characters'],
      maxlength: [100, 'Destination name must be at most 100 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      trim: true,
      lowercase: true,
      match: [SLUG_REGEX, 'Slug must use lowercase letters, numbers, and hyphens'],
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      minlength: [2, 'State must be at least 2 characters'],
      maxlength: [100, 'State must be at most 100 characters'],
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
      default: 'India',
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [1, 'Description cannot be empty'],
      maxlength: [2000, 'Description must be at most 2000 characters'],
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
    active: {
      type: Boolean,
      default: true,
    },
  },
  baseSchemaOptions('destinations')
);

destinationSchema.index({ slug: 1 }, { unique: true });

export const Destination =
  mongoose.models.Destination || mongoose.model('Destination', destinationSchema);
