import mongoose, { Schema } from 'mongoose';

const saleSchema = new Schema(
  {
    recipeId: { type: Schema.Types.ObjectId, ref: 'Recipe', required: true },
    recipeName: { type: String, required: true },
    category: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    revenue: { type: Number, required: true },
    size: { type: String, enum: ['regular', 'large'], default: 'regular' },
    type: { type: String, enum: ['ADD', 'REMOVE'], default: 'ADD' },
    status: { type: String, enum: ['PENDING', 'VERIFIED', 'REJECTED'], default: 'PENDING', index: true },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    submittedByName: { type: String, default: '' },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: Date,
  },
  { collection: 'sales', timestamps: true }
);

saleSchema.index({ status: 1, verifiedAt: -1 });
saleSchema.index({ status: 1, createdAt: -1 });
saleSchema.index({ recipeId: 1, status: 1 });
saleSchema.index({ submittedBy: 1, status: 1 });

export const Sale = mongoose.model('Sale', saleSchema);
