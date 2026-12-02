import mongoose from 'mongoose';
import { baseSchemaOptions } from '../utils/validators.js';

const schemaMigrationSchema = new mongoose.Schema(
  {
    version: {
      type: String,
      required: [true, 'Migration version is required'],
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Migration name is required'],
      trim: true,
    },
    appliedAt: {
      type: Date,
      required: [true, 'appliedAt is required'],
    },
  },
  baseSchemaOptions('schema_migrations', { timestamps: false })
);

schemaMigrationSchema.index({ version: 1 }, { unique: true });

export const SchemaMigration =
  mongoose.models.SchemaMigration ||
  mongoose.model('SchemaMigration', schemaMigrationSchema);
