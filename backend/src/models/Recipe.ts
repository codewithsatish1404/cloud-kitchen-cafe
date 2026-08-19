import mongoose, { Schema } from 'mongoose';

const recipeSchema = new Schema(
  {
    name: { type: String, required: true },
    description: String,
    category: String,
    image: String,
    price: Schema.Types.Mixed,
    prepTime: String,
    cookTime: String,
    serving: Number,
    ingredients: [String],
    preparation: [String],
    note: String,
    isVeg: Boolean,
    sources: {
      sauce: String,
      filling: String,
    },
  },
  { collection: 'recipes', timestamps: true }
);

recipeSchema.index({ category: 1, name: 1 });
recipeSchema.index({ name: 1 });
recipeSchema.index({ isVeg: 1, category: 1 });

export const Recipe = mongoose.model('Recipe', recipeSchema);
