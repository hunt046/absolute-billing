import mongoose from 'mongoose';

const PaymentSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      default: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
    },
    d: { type: String, required: true },
    a: { type: Number, required: true, min: 0 },
    mode: { type: String, default: 'Cash' }
  },
  { _id: false }
);

const MemberSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clubId: { type: String, default: 'absolute-fitness', index: true },
    name: { type: String, required: true, trim: true },
    mob: { type: String, default: '', trim: true },
    dob: { type: String, default: '', trim: true },
    emergencyContact: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    type: { type: String, enum: ['Gym', 'PT'], default: 'Gym' },
    months: { type: Number, default: 1 },
    tr: { type: String, default: '' },
    start: { type: String, required: true },
    end: { type: String, required: true },
    fee: { type: Number, required: true, min: 0 },
    sessionsTotal: { type: Number, default: 0, min: 0 },
    sessionsDone: { type: Number, default: 0, min: 0 },
    pays: { type: [PaymentSchema], default: [] },
    offer: { type: mongoose.Schema.Types.Mixed, default: null }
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

export default mongoose.models.Member || mongoose.model('Member', MemberSchema);
