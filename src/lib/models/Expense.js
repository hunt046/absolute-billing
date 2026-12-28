import mongoose from 'mongoose';

const ExpenseSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    clubId: { type: String, default: 'absolute-fitness', index: true },
    cat: { type: String, required: true, trim: true },
    note: { type: String, default: '', trim: true },
    a: { type: Number, required: true, min: 0 },
    d: { type: String, required: true },
    mode: { type: String, default: 'Cash' }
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

export default mongoose.models.Expense || mongoose.model('Expense', ExpenseSchema);
