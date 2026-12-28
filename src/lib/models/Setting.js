import mongoose from 'mongoose';

const SettingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    clubId: { type: String, default: 'absolute-fitness', index: true },
    rates: {
      type: Object,
      default: { 0: 0, 1: 0, 3: 0, 6: 0, 12: 0 }
    },
    offers: {
      type: mongoose.Schema.Types.Mixed,
      default: []
    }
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

export default mongoose.models.Setting || mongoose.model('Setting', SettingSchema);
