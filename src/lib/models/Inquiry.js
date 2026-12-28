import mongoose from 'mongoose';

const InquirySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clubId: { type: String, default: 'absolute-fitness', index: true },
    name: { type: String, required: true, trim: true },
    mob: { type: String, default: '', trim: true },
    dob: { type: String, default: '', trim: true },
    emergencyContact: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    interestedType: { type: String, enum: ['Gym', 'PT'], default: 'Gym' },
    months: { type: Number, default: 1 },
    tr: { type: String, default: '' },
    expectedStartDate: { type: String, default: '', trim: true },
    quotedFee: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: '', trim: true },
    status: { type: String, enum: ['open', 'converted', 'closed'], default: 'open', index: true },
    convertedMemberId: { type: String, default: '' },
    convertedAt: { type: String, default: '' }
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

export default mongoose.models.Inquiry || mongoose.model('Inquiry', InquirySchema);
