import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockReq, mockRes } from '../helpers/http';

const Recipe = vi.hoisted(() => ({
  findById: vi.fn(),
}));
const Sale = vi.hoisted(() => ({
  create: vi.fn(),
  aggregate: vi.fn(),
  find: vi.fn(),
  findById: vi.fn(),
}));
const User = vi.hoisted(() => ({
  findById: vi.fn(),
}));

vi.mock('../../src/models/Recipe', () => ({ Recipe }));
vi.mock('../../src/models/Sale', () => ({ Sale }));
vi.mock('../../src/models/User', () => ({ User }));

import { reviewSale, submitSale } from '../../src/controllers/sales.controller';

const RECIPE_ID = '507f1f77bcf86cd799439011';

describe('sales controller', () => {
  beforeEach(() => {
    Recipe.findById.mockReset();
    Sale.create.mockReset();
    Sale.aggregate.mockReset();
    Sale.findById.mockReset();
    User.findById.mockReset();
  });

  it('rejects an invalid recipe id or quantity', async () => {
    const res = mockRes();
    await submitSale(mockReq({ body: { recipeId: 'bad', quantity: 1 }, user: { id: '1', role: 'WORKER', email: 'w@c.com' } }), res);
    expect(res.statusCode).toBe(400);
  });

  it('returns 404 when the recipe does not exist', async () => {
    Recipe.findById.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(null),
      }),
    });
    const res = mockRes();
    await submitSale(
      mockReq({
        body: { recipeId: RECIPE_ID, quantity: 2, action: 'add', size: 'regular' },
        user: { id: '1', role: 'WORKER', email: 'w@c.com' },
      }),
      res
    );
    expect(res.statusCode).toBe(404);
  });

  it('creates a PENDING sale from recipe price', async () => {
    Recipe.findById.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          name: 'Veg Burger',
          category: 'burger',
          price: { regular: 120, large: null },
        }),
      }),
    });
    User.findById.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({ name: 'Sam' }),
      }),
    });
    Sale.create.mockResolvedValue({
      _id: 'aaaaaaaaaaaaaaaaaaaaaaaa',
      status: 'PENDING',
      type: 'ADD',
      quantity: 2,
    });

    const res = mockRes();
    await submitSale(
      mockReq({
        body: { recipeId: RECIPE_ID, quantity: 2, action: 'add', size: 'regular' },
        user: { id: '507f1f77bcf86cd799439012', role: 'WORKER', email: 'sam@cafe.com' },
      }),
      res
    );

    expect(res.statusCode).toBe(201);
    expect(Sale.create).toHaveBeenCalledWith(
      expect.objectContaining({
        recipeName: 'Veg Burger',
        quantity: 2,
        unitPrice: 120,
        revenue: 240,
        status: 'PENDING',
        type: 'ADD',
      })
    );
  });

  it('rejects an invalid review action', async () => {
    const res = mockRes();
    await reviewSale(mockReq({ params: { id: RECIPE_ID }, body: { action: 'maybe' } }), res);
    expect(res.statusCode).toBe(400);
  });
});
