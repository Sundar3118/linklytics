import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IUrl extends Document {
  _id: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  originalUrl: string;
  shortCode: string;
  customAlias: string | null;
  title: string;
  clickCount: number;
  isActive: boolean;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const urlSchema = new Schema<IUrl>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    originalUrl: {
      type: String,
      required: [true, 'Original URL is required'],
      trim: true,
      maxlength: [2048, 'URL cannot exceed 2048 characters'],
    },
    shortCode: {
      type: String,
      required: [true, 'Short code is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Short code must be at least 3 characters'],
      maxlength: [40, 'Short code cannot exceed 40 characters'],
      index: true,
    },
    customAlias: {
      type: String,
      default: null,
      trim: true,
      maxlength: [40, 'Custom alias cannot exceed 40 characters'],
    },
    title: {
      type: String,
      default: '',
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    clickCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

urlSchema.index({ ownerId: 1, createdAt: -1 });
urlSchema.index({ ownerId: 1, clickCount: -1 });
urlSchema.index({ ownerId: 1, isActive: 1, expiresAt: 1 });

export const Url: Model<IUrl> =
  (mongoose.models.Url as Model<IUrl>) || mongoose.model<IUrl>('Url', urlSchema);
