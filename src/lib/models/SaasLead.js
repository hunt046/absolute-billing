import mongoose from 'mongoose';

const SaasLeadSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    gymName: { type: String, required: true, trim: true },
    mob: { type: String, required: true, trim: true },
    city: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    status: { type: String, enum: ['new', 'onboarded', 'archived'], default: 'new', index: true }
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

export default mongoose.models.SaasLead || mongoose.model('SaasLead', SaasLeadSchema);
