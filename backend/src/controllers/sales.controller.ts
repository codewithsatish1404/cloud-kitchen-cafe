import mongoose from 'mongoose';
import { Request, Response } from 'express';
import { Recipe } from '../models/Recipe';
import { Sale } from '../models/Sale';
import { User } from '../models/User';
import { isValidObjectId, unitPriceForSize } from '../utils/query';

type SaleType = 'ADD' | 'REMOVE';

function toObjectId(id: string) {
  return new mongoose.Types.ObjectId(id);
}

async function netVerifiedQuantity(recipeId: string): Promise<number> {
  const [row] = await Sale.aggregate([
    { $match: { recipeId: toObjectId(recipeId), status: 'VERIFIED' } },
    {
      $group: {
        _id: null,
        total: {
          $sum: {
            $cond: [{ $eq: ['$type', 'REMOVE'] }, { $multiply: ['$quantity', -1] }, '$quantity'],
          },
        },
      },
    },
  ]);
  return row?.total ?? 0;
}

export async function submitSale(req: Request, res: Response): Promise<void> {
  const recipeId = String(req.body?.recipeId ?? '');
  const quantity = Math.floor(Number(req.body?.quantity));
  const type: SaleType = String(req.body?.action ?? 'add').toLowerCase() === 'remove' ? 'REMOVE' : 'ADD';
  const size = String(req.body?.size ?? 'regular').toLowerCase() === 'large' ? 'large' : 'regular';

  if (!isValidObjectId(recipeId) || !Number.isFinite(quantity) || quantity < 1 || quantity > 999) {
    res.status(400).json({ message: 'Enter a valid recipe and quantity of at least 1.' });
    return;
  }

  const recipe = await Recipe.findById(recipeId).select('name category price').lean();
  if (!recipe) {
    res.status(404).json({ message: 'Recipe not found.' });
    return;
  }

  const unitPrice = unitPriceForSize(recipe.price, size);
  if (unitPrice == null || unitPrice < 0) {
    res.status(400).json({ message: 'This recipe does not have a valid price.' });
    return;
  }

  if (type === 'REMOVE') {
    const available = await netVerifiedQuantity(recipeId);
    if (quantity > available) {
      res.status(400).json({ message: 'Cannot remove more than verified items sold for this recipe.' });
      return;
    }
  }

  const actor = await User.findById(req.user?.id).select('name').lean();

  const sale = await Sale.create({
    recipeId,
    recipeName: recipe.name,
    category: recipe.category ?? '',
    quantity,
    unitPrice,
    revenue: unitPrice * quantity,
    size,
    type,
    status: 'PENDING',
    submittedBy: req.user?.id,
    submittedByName: actor?.name ?? '',
  });

  res.status(201).json({
    message: 'Sale submitted for admin verification.',
    sale: {
      id: String(sale._id),
      status: sale.status,
      type: sale.type,
      quantity: sale.quantity,
    },
  });
}

export async function listPendingSales(_req: Request, res: Response): Promise<void> {
  const sales = await Sale.find({ status: 'PENDING' }).sort({ createdAt: -1 }).lean().maxTimeMS(8000);
  res.json({
    sales: sales.map((sale) => ({
      id: String(sale._id),
      recipeId: String(sale.recipeId),
      recipeName: sale.recipeName,
      category: sale.category,
      imageUrl: `/api/recipes/${String(sale.recipeId)}/image`,
      quantity: sale.quantity,
      unitPrice: sale.unitPrice,
      revenue: sale.revenue,
      size: sale.size,
      type: sale.type,
      submittedByName: sale.submittedByName,
      createdAt: sale.createdAt,
    })),
  });
}

export async function reviewSale(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id ?? '');
  const action = String(req.body?.action ?? '').toLowerCase();
  if (!isValidObjectId(id) || (action !== 'verify' && action !== 'reject')) {
    res.status(400).json({ message: 'Invalid review action.' });
    return;
  }

  const sale = await Sale.findById(id);
  if (!sale || sale.status !== 'PENDING') {
    res.status(404).json({ message: 'Pending sale not found.' });
    return;
  }

  if (action === 'verify' && sale.type === 'REMOVE') {
    const available = await netVerifiedQuantity(String(sale.recipeId));
    if (sale.quantity > available) {
      res.status(400).json({ message: 'Cannot verify this removal; it exceeds verified stock.' });
      return;
    }
  }

  sale.status = action === 'verify' ? 'VERIFIED' : 'REJECTED';
  sale.verifiedBy = req.user?.id ? new mongoose.Types.ObjectId(req.user.id) : undefined;
  sale.verifiedAt = new Date();
  await sale.save();

  res.json({
    sale: {
      id: String(sale._id),
      status: sale.status,
    },
  });
}
