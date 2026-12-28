import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type DeviceCategory = 'Desktop' | 'Mobile' | 'Tablet' | 'Bot' | 'Unknown';

export interface IClickEvent extends Document {
  _id: mongoose.Types.ObjectId;
  urlId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  clickedAt: Date;
  referrer: string;
  deviceType: DeviceCategory;
  browser: string;
  os: string;
  country: string | null;
}

const clickEventSchema = new Schema<IClickEvent>(
  {
    urlId: {
      type: Schema.Types.ObjectId,
      ref: 'Url',
      required: true,
      index: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    clickedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    referrer: {
      type: String,
      default: 'Direct',
      trim: true,
      maxlength: [255, 'Referrer cannot exceed 255 characters'],
    },
    deviceType: {
      type: String,
      enum: ['Desktop', 'Mobile', 'Tablet', 'Bot', 'Unknown'],
      default: 'Unknown',
    },
    browser: {
      type: String,
      default: 'Unknown',
      trim: true,
      maxlength: [64, 'Browser cannot exceed 64 characters'],
    },
    os: {
      type: String,
      default: 'Unknown',
      trim: true,
      maxlength: [64, 'OS cannot exceed 64 characters'],
    },
    country: {
      type: String,
      default: null,
      trim: true,
      maxlength: [64, 'Country cannot exceed 64 characters'],
    },
  },
  {
    versionKey: false,
  }
);

clickEventSchema.index({ urlId: 1, clickedAt: -1 });
clickEventSchema.index({ ownerId: 1, clickedAt: -1 });

export const ClickEvent: Model<IClickEvent> =
  (mongoose.models.ClickEvent as Model<IClickEvent>) ||
  mongoose.model<IClickEvent>('ClickEvent', clickEventSchema);
