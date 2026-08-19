import { Request, Response } from 'express';
import { Method } from '../models/Method';
import { Recipe } from '../models/Recipe';
import {
  extractTips,
  matchKitchenOption,
  parseAssemblyWorkflow,
  parseOptionCards,
  recipeSourceValue,
} from '../utils/kitchen';
import { escapeRegex, extractPrices, isValidObjectId, parseDataImage, parseOptionalInt, parsePositiveInt } from '../utils/query';

const LIST_SELECT = 'name description category price prepTime cookTime isVeg';

function toListItem(doc: Record<string, unknown>) {
  const id = String(doc._id);
  const prices = extractPrices(doc.price);
  return {
    id,
    name: doc.name ?? '',
    description: doc.description ?? '',
    category: doc.category ?? '',
    price: prices.regular,
    prices,
    hasLargePrice: prices.large != null,
    prepTime: doc.prepTime ?? '',
    cookTime: doc.cookTime ?? '',
    isVeg: Boolean(doc.isVeg),
    imageUrl: `/api/recipes/${id}/image`,
  };
}

function categoryFilter(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const category = value.trim();
  if (!category || category.toLowerCase() === 'all' || category.length > 80) {
    return null;
  }

  return category;
}

function priceClause(minPrice: number | null, maxPrice: number | null): Record<string, unknown> | null {
  const range: Record<string, number> = {};
  if (minPrice != null) {
    range.$gte = minPrice;
  }
  if (maxPrice != null) {
    range.$lte = maxPrice;
  }
  if (Object.keys(range).length === 0) {
    return null;
  }

  return {
    $or: [{ 'price.regular': range }, { price: range }],
  };
}

function dateClause(period: string): Record<string, unknown> | null {
  const now = Date.now();
  if (period === '7d') {
    return { createdAt: { $gte: new Date(now - 7 * 24 * 60 * 60 * 1000) } };
  }
  if (period === '30d') {
    return { createdAt: { $gte: new Date(now - 30 * 24 * 60 * 60 * 1000) } };
  }
  if (period === 'year') {
    return { createdAt: { $gte: new Date(new Date().getFullYear(), 0, 1) } };
  }
  return null;
}

export function sortClause(sort: string): Record<string, 1 | -1> {
  switch (sort) {
    case 'name_desc':
      return { name: -1 };
    case 'price_asc':
      return { 'price.regular': 1, name: 1 };
    case 'price_desc':
      return { 'price.regular': -1, name: 1 };
    case 'date_newest':
      return { createdAt: -1, name: 1 };
    case 'date_oldest':
      return { createdAt: 1, name: 1 };
    default:
      return { name: 1 };
  }
}

function buildFilter(query: Request['query']): Record<string, unknown> {
  const clauses: Record<string, unknown>[] = [];
  const search = String(query.search ?? '').trim();
  const diet = String(query.diet ?? '').trim().toLowerCase();
  const category = categoryFilter(query.category);
  const minPrice = parseOptionalInt(query.minPrice, 10000);
  const maxPrice = parseOptionalInt(query.maxPrice, 10000);
  const period = String(query.date ?? '').trim().toLowerCase();

  if (search.length >= 1) {
    clauses.push({ name: { $regex: escapeRegex(search.slice(0, 80)), $options: 'i' } });
  }

  if (category) {
    clauses.push({ category });
  }

  if (diet === 'veg') {
    clauses.push({ isVeg: true });
  } else if (diet === 'non-veg') {
    clauses.push({ isVeg: false });
  }

  const price = priceClause(minPrice, maxPrice);
  if (price) {
    clauses.push(price);
  }

  const added = dateClause(period);
  if (added) {
    clauses.push(added);
  }

  if (clauses.length === 0) {
    return {};
  }
  if (clauses.length === 1) {
    return clauses[0];
  }
  return { $and: clauses };
}

export async function listRecipes(req: Request, res: Response): Promise<void> {
  const page = parsePositiveInt(req.query.page, 1, 500);
  const limit = parsePositiveInt(req.query.limit, 20, 50);
  const skip = (page - 1) * limit;
  const sort = String(req.query.sort ?? 'name_asc').trim();
  const filter = buildFilter(req.query);

  const [items, total] = await Promise.all([
    Recipe.find(filter).select(LIST_SELECT).sort(sortClause(sort)).skip(skip).limit(limit).lean().maxTimeMS(8000),
    Recipe.countDocuments(filter).maxTimeMS(8000),
  ]);

  res.json({
    recipes: items.map((item) => toListItem(item as Record<string, unknown>)),
    page,
    limit,
    total,
    hasMore: skip + items.length < total,
  });
}

export async function listCategories(_req: Request, res: Response): Promise<void> {
  const grouped = await Recipe.aggregate<{ _id: string; count: number }>([
    { $match: { category: { $type: 'string', $ne: '' } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  res.json({
    categories: grouped.map((item) => ({
      value: item._id,
      count: item.count,
    })),
  });
}

export async function getRecipe(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id ?? '');
  if (!isValidObjectId(id)) {
    res.status(404).json({ message: 'Recipe not found' });
    return;
  }

  const recipe = await Recipe.findById(id).select('-__v').lean().maxTimeMS(8000);
  if (!recipe) {
    res.status(404).json({ message: 'Recipe not found' });
    return;
  }

  const { image, ...rest } = recipe as Record<string, unknown> & { image?: string };
  const station = rest.category
    ? await Method.findOne({ category: rest.category }).select('-__v').lean()
    : null;

  const recipeSauce = recipeSourceValue(rest.sources, 'sauce');
  const recipeFilling = recipeSourceValue(rest.sources, 'filling');
  const recipeName = String(rest.name ?? '');

  res.json({
    ...toListItem(rest as Record<string, unknown>),
    serving: rest.serving ?? 1,
    ingredients: rest.ingredients ?? [],
    preparation: rest.preparation ?? [],
    note: rest.note ?? '',
    recipeSauce,
    recipeFilling,
    sources: rest.sources ?? { sauce: '', filling: '' },
    hasImage: Boolean(image),
    createdAt: rest.createdAt,
    updatedAt: rest.updatedAt,
    sauceProcess: matchKitchenOption(parseOptionCards(station?.sauce), recipeName, recipeSauce),
    fillingProcess: matchKitchenOption(parseOptionCards(station?.fillings), recipeName, recipeFilling),
    assemblyWorkflow: parseAssemblyWorkflow(station?.method),
    tips: extractTips(station?.method, rest.note),
  });
}

export async function getRecipeImage(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id ?? '');
  if (!isValidObjectId(id)) {
    res.status(400).end();
    return;
  }

  const recipe = await Recipe.findById(id).select('image').lean().maxTimeMS(4000);
  if (!recipe?.image) {
    res.status(404).end();
    return;
  }

  const parsed = parseDataImage(recipe.image);
  if (!parsed) {
    res.status(404).end();
    return;
  }

  res.setHeader('Content-Type', parsed.mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
  res.send(parsed.buffer);
}

function clip(value: unknown, max: number): string {
  return String(value ?? '').trim().slice(0, max);
}

function parseLines(value: unknown): string[] {
  let items: string[] = [];
  if (Array.isArray(value)) {
    items = value.map((item) => String(item).trim()).filter(Boolean);
  } else if (typeof value === 'string') {
    items = value.split(/\n|,/).map((item) => item.trim()).filter(Boolean);
  }
  return items.slice(0, 80).map((item) => item.slice(0, 500));
}

function recipePayload(body: Record<string, unknown>, existingPrice?: unknown) {
  const category = clip(body.category, 80);
  const regular = Number(body.priceRegular ?? body.price);
  const large = Number(body.priceLarge);
  const isPizza = category.toLowerCase() === 'pizza';
  const existing = extractPrices(existingPrice);

  const price: { regular: number; large?: number } = {
    regular: Number.isFinite(regular) ? regular : existing.regular ?? 0,
  };
  if (isPizza && Number.isFinite(large)) {
    price.large = large;
  } else if (isPizza && existing.large != null) {
    price.large = existing.large;
  }

  const payload: Record<string, unknown> = {
    name: clip(body.name, 120),
    description: clip(body.description, 2000),
    category,
    price,
    prepTime: clip(body.prepTime, 40),
    cookTime: clip(body.cookTime, 40),
    serving: Number(body.serving) || 1,
    isVeg: body.isVeg === false || body.isVeg === 'false' ? false : Boolean(body.isVeg),
    ingredients: parseLines(body.ingredients),
    preparation: parseLines(body.preparation),
    note: clip(body.note, 2000),
    sources: {
      sauce: clip(body.sauce, 200),
      filling: clip(body.filling, 200),
    },
  };

  const image = String(body.image ?? '');
  if (image.startsWith('data:image/') && parseDataImage(image)) {
    payload.image = image;
  }

  return payload;
}

function validateRecipe(payload: Record<string, unknown>): string | null {
  const name = String(payload.name ?? '');
  const category = String(payload.category ?? '');
  const description = String(payload.description ?? '');
  const prepTime = String(payload.prepTime ?? '');
  const cookTime = String(payload.cookTime ?? '');
  const ingredients = payload.ingredients as string[];
  const preparation = payload.preparation as string[];
  const price = payload.price as { regular: number };
  if (name.length < 2) return 'Name is required.';
  if (!category) return 'Category is required.';
  if (description.length < 4) return 'Description is required.';
  if (!Number.isFinite(price.regular) || price.regular < 0) return 'Regular price is required.';
  if (!prepTime) return 'Preparation time is required.';
  if (!cookTime) return 'Cooking time is required.';
  if (!Number(payload.serving)) return 'Serving is required.';
  if (typeof payload.isVeg !== 'boolean') return 'Veg or non-veg is required.';
  if (!ingredients.length) return 'Add at least one ingredient.';
  if (!preparation.length) return 'Add at least one preparation step.';
  return null;
}

export async function createRecipe(req: Request, res: Response): Promise<void> {
  const payload = recipePayload(req.body ?? {});
  const error = validateRecipe(payload);
  if (error) {
    res.status(400).json({ message: error });
    return;
  }

  const created = await Recipe.create(payload);
  res.status(201).json({ recipe: toListItem(created.toObject() as Record<string, unknown>) });
}

export async function updateRecipe(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id ?? '');
  if (!isValidObjectId(id)) {
    res.status(404).json({ message: 'Recipe not found' });
    return;
  }

  const current = await Recipe.findById(id).select('price').lean();
  if (!current) {
    res.status(404).json({ message: 'Recipe not found' });
    return;
  }

  const payload = recipePayload(req.body ?? {}, current.price);
  const error = validateRecipe(payload);
  if (error) {
    res.status(400).json({ message: error });
    return;
  }

  const updated = await Recipe.findByIdAndUpdate(id, payload, { returnDocument: 'after' }).lean();
  if (!updated) {
    res.status(404).json({ message: 'Recipe not found' });
    return;
  }

  res.json({ recipe: toListItem(updated as Record<string, unknown>) });
}

export async function deleteRecipe(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id ?? '');
  if (!isValidObjectId(id)) {
    res.status(404).json({ message: 'Recipe not found' });
    return;
  }

  const deleted = await Recipe.findByIdAndDelete(id).lean();
  if (!deleted) {
    res.status(404).json({ message: 'Recipe not found' });
    return;
  }

  res.json({ message: 'Recipe deleted.' });
}
