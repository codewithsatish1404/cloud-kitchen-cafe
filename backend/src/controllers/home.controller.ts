import mongoose from 'mongoose';
import { Request, Response } from 'express';
import { Method } from '../models/Method';
import { Recipe } from '../models/Recipe';
import { Sale } from '../models/Sale';
import { isBlankKitchenField, parseAssemblyWorkflow } from '../utils/kitchen';

const CACHE_MS = 20_000;
const CARD_SELECT = 'name description category prepTime cookTime isVeg';
const FEATURED_CATEGORIES = ['pizza', 'salad', 'hot-coffee', 'burger'];
const SPECIAL_CATEGORIES = ['tea', 'pasta', 'shakes', 'cold-coffee'];

let cache: { expires: number; payload: Record<string, unknown> } | null = null;

export function resetHomeSnapshotCache(): void {
  cache = null;
}

function clip(value: unknown, max: number): string {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max).trim()}…`;
}

function stationFocus(hasSauce: boolean, hasFilling: boolean, steps: number): string {
  if (hasSauce && hasFilling) {
    return 'Sauce and filling line';
  }
  if (hasSauce) {
    return 'Sauce station';
  }
  if (hasFilling) {
    return 'Filling station';
  }
  if (steps > 0) {
    return 'Assembly pass';
  }
  return 'Prep station';
}

function toHighlight(item: {
  _id?: unknown;
  name?: string;
  description?: string;
  category?: string;
  prepTime?: string;
  cookTime?: string;
  isVeg?: boolean;
}) {
  const id = String(item._id ?? '');
  return {
    id,
    name: clip(item.name, 60),
    description: clip(item.description, 90),
    category: clip(item.category, 40),
    prepTime: clip(item.prepTime, 24),
    cookTime: clip(item.cookTime, 24),
    isVeg: Boolean(item.isVeg),
    imageUrl: `/api/recipes/${id}/image`,
  };
}

type RecipeCard = {
  _id?: unknown;
  name?: string;
  description?: string;
  category?: string;
  prepTime?: string;
  cookTime?: string;
  isVeg?: boolean;
};

function onePerCategory(pool: RecipeCard[], categories: string[], limit: number, used: Set<string>): RecipeCard[] {
  const byCategory = new Map<string, RecipeCard>();
  for (const item of pool) {
    const key = String(item.category ?? '').toLowerCase();
    if (key && !byCategory.has(key)) {
      byCategory.set(key, item);
    }
  }

  const picked: RecipeCard[] = [];
  for (const category of categories) {
    const item = byCategory.get(category);
    const id = item ? String(item._id) : '';
    if (item && id && !used.has(id)) {
      picked.push(item);
      used.add(id);
    }
    if (picked.length >= limit) {
      break;
    }
  }
  return picked;
}

function fillCards(base: RecipeCard[], pool: RecipeCard[], limit: number, used: Set<string>): RecipeCard[] {
  const next = [...base];
  for (const item of pool) {
    if (next.length >= limit) {
      break;
    }
    const id = String(item._id ?? '');
    if (!id || used.has(id)) {
      continue;
    }
    next.push(item);
    used.add(id);
  }
  return next;
}

async function rankedRecipeIds(sortField: 'orders' | 'items', limit: number): Promise<string[]> {
  const rows = await Sale.aggregate<{ _id: unknown }>(
    [
      { $match: { status: 'VERIFIED', type: 'ADD' } },
      {
        $group: {
          _id: '$recipeId',
          orders: { $sum: 1 },
          items: { $sum: '$quantity' },
        },
      },
      { $sort: sortField === 'orders' ? { orders: -1, items: -1 } : { items: -1, orders: -1 } },
      { $limit: limit },
    ],
    { maxTimeMS: 8000 }
  );
  return rows.map((row) => String(row._id)).filter((id) => mongoose.isValidObjectId(id));
}

async function recipesByIds(ids: string[]): Promise<RecipeCard[]> {
  if (!ids.length) {
    return [];
  }
  const docs = await Recipe.find({ _id: { $in: ids } }).select(CARD_SELECT).lean().maxTimeMS(6000);
  const map = new Map(docs.map((doc) => [String(doc._id), doc as RecipeCard]));
  return ids.map((id) => map.get(id)).filter((item): item is RecipeCard => Boolean(item));
}

export async function homeSnapshot(_req: Request, res: Response): Promise<void> {
  if (cache && cache.expires > Date.now()) {
    res.setHeader('Cache-Control', 'public, max-age=15');
    res.json(cache.payload);
    return;
  }

  const [recipeCount, vegCount, categoryRows, methods, featuredPool, specialPool, popularIds, bestsellerIds, filler] =
    await Promise.all([
      Recipe.countDocuments().maxTimeMS(6000),
      Recipe.countDocuments({ isVeg: true }).maxTimeMS(6000),
      Recipe.aggregate<{ _id: string; count: number }>(
        [
          { $match: { category: { $type: 'string', $ne: '' } } },
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
        ],
        { maxTimeMS: 8000 }
      ),
      Method.find().select('category sauce fillings method').sort({ category: 1 }).lean().maxTimeMS(8000),
      Recipe.find({ category: { $in: FEATURED_CATEGORIES } })
        .select(CARD_SELECT)
        .sort({ name: 1 })
        .limit(24)
        .lean()
        .maxTimeMS(6000),
      Recipe.find({ category: { $in: SPECIAL_CATEGORIES } })
        .select(CARD_SELECT)
        .sort({ name: 1 })
        .limit(24)
        .lean()
        .maxTimeMS(6000),
      rankedRecipeIds('orders', 12),
      rankedRecipeIds('items', 12),
      Recipe.find().select(CARD_SELECT).sort({ name: 1 }).limit(24).lean().maxTimeMS(6000),
    ]);

  const used = new Set<string>();
  const featuredDocs = fillCards(
    onePerCategory(featuredPool as RecipeCard[], FEATURED_CATEGORIES, 4, used),
    featuredPool as RecipeCard[],
    4,
    used
  );
  const specialDocs = fillCards(
    onePerCategory(specialPool as RecipeCard[], SPECIAL_CATEGORIES, 4, used),
    specialPool as RecipeCard[],
    4,
    used
  );
  const popularDocs = fillCards(await recipesByIds(popularIds), filler as RecipeCard[], 4, used);
  const bestsellerDocs = fillCards(await recipesByIds(bestsellerIds), filler as RecipeCard[], 4, used);

  const featured = fillCards(featuredDocs, filler as RecipeCard[], 4, used).map(toHighlight);
  const specials = fillCards(specialDocs, filler as RecipeCard[], 4, used).map(toHighlight);
  const popular = popularDocs.map(toHighlight);
  const bestsellers = bestsellerDocs.map(toHighlight);

  const countByCategory = new Map(
    categoryRows.map((row) => [String(row._id).toLowerCase(), row.count])
  );

  let stations = methods.map((item) => {
    const category = clip(item.category, 40);
    const hasSauce = !isBlankKitchenField(item.sauce);
    const hasFilling = !isBlankKitchenField(item.fillings);
    const steps = parseAssemblyWorkflow(item.method).length;
    return {
      category,
      focus: stationFocus(hasSauce, hasFilling, steps),
      hasSauce,
      hasFilling,
      stepCount: Math.min(steps, 12),
      itemCount: countByCategory.get(category.toLowerCase()) ?? 0,
    };
  });

  if (!stations.length) {
    stations = categoryRows.slice(0, 12).map((row) => ({
      category: row._id,
      focus: 'Menu station',
      hasSauce: false,
      hasFilling: false,
      stepCount: 0,
      itemCount: row.count,
    }));
  }

  const payload = {
    recipeCount,
    vegCount,
    nonVegCount: Math.max(0, recipeCount - vegCount),
    stationCount: stations.length,
    categoryCount: categoryRows.length,
    featured,
    popular,
    bestsellers,
    specials,
    stations,
  };

  cache = { expires: Date.now() + CACHE_MS, payload };
  res.setHeader('Cache-Control', 'public, max-age=15');
  res.json(payload);
}
