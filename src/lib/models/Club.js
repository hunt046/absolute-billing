import mongoose from 'mongoose';
import { DEFAULT_CLUB } from '@/lib/club-constants';

const ClubSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    subtitle: { type: String, default: DEFAULT_CLUB.subtitle, trim: true },
    logoUrl: { type: String, default: DEFAULT_CLUB.logoUrl, trim: true },
    receiptPrefix: { type: String, default: DEFAULT_CLUB.receiptPrefix, trim: true },
    phone: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
    planExpiry: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    features: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

export default mongoose.models.Club || mongoose.model('Club', ClubSchema);
