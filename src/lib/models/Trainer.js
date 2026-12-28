import mongoose from 'mongoose';

const TrainerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clubId: { type: String, default: 'absolute-fitness', index: true },
    name: { type: String, required: true, trim: true },
    mob: { type: String, default: '', trim: true },
    sal: { type: Number, default: 0, min: 0 }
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

export default mongoose.models.Trainer || mongoose.model('Trainer', TrainerSchema);
