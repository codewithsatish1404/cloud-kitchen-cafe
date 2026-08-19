import mongoose, { Schema } from 'mongoose';

const methodSchema = new Schema(
  {
    category: { type: String, required: true },
    sauce: String,
    fillings: String,
    method: String,
  },
  { collection: 'methods', timestamps: true }
);

methodSchema.index({ category: 1 });

export const Method = mongoose.model('Method', methodSchema);
