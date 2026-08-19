import { describe, expect, it, vi } from 'vitest';
import { mockReq, mockRes } from '../helpers/http';

const Recipe = vi.hoisted(() => ({
  find: vi.fn(),
  countDocuments: vi.fn(),
}));

vi.mock('../../src/models/Recipe', () => ({ Recipe }));
vi.mock('../../src/models/Method', () => ({ Method: { findOne: vi.fn() } }));

import { listRecipes, sortClause } from '../../src/controllers/recipes.controller';

describe('recipe sort', () => {
  it('maps UI sort values to Mongo sort objects', () => {
    expect(sortClause('name_asc')).toEqual({ name: 1 });
    expect(sortClause('name_desc')).toEqual({ name: -1 });
    expect(sortClause('price_asc')).toEqual({ 'price.regular': 1, name: 1 });
    expect(sortClause('price_desc')).toEqual({ 'price.regular': -1, name: 1 });
    expect(sortClause('date_newest')).toEqual({ createdAt: -1, name: 1 });
    expect(sortClause('date_oldest')).toEqual({ createdAt: 1, name: 1 });
    expect(sortClause('unknown')).toEqual({ name: 1 });
  });

  it('passes the sort clause into the recipe list query', async () => {
    let usedSort: unknown;
    const chain = {
      select: vi.fn().mockReturnThis(),
      sort: vi.fn((value: unknown) => {
        usedSort = value;
        return chain;
      }),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockReturnThis(),
      maxTimeMS: vi.fn().mockResolvedValue([]),
    };
    Recipe.find.mockReturnValue(chain);
    Recipe.countDocuments.mockReturnValue({
      maxTimeMS: vi.fn().mockResolvedValue(0),
    });

    const res = mockRes();
    await listRecipes(mockReq({ query: { sort: 'price_desc', page: '1', limit: '20' } }), res);

    expect(usedSort).toEqual({ 'price.regular': -1, name: 1 });
    expect(res.body).toMatchObject({ recipes: [], page: 1, total: 0, hasMore: false });
  });
});
