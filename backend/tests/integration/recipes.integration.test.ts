import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { auth, getApp, loginAdmin, startIntegrationApp, stopIntegrationApp } from './harness';

describe('Phase 3 — Recipes', () => {
  beforeAll(async () => {
    await startIntegrationApp();
  });

  afterAll(async () => {
    await stopIntegrationApp();
  });

  async function adminAuth() {
    const session = await loginAdmin();
    return auth(session.accessToken);
  }

  it('GET /api/recipes requires authentication', async () => {
    const res = await request(getApp()).get('/api/recipes');
    expect(res.status).toBe(401);
  });

  it('GET /api/recipes returns the fixture list', async () => {
    const res = await request(getApp()).get('/api/recipes').set(await adminAuth());
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.recipes).toHaveLength(3);
    expect(res.body.recipes[0]).toHaveProperty('imageUrl');
    expect(res.body.recipes[0]).not.toHaveProperty('image');
  });

  it('filters by search, category, diet, price, and date', async () => {
    const headers = await adminAuth();

    const search = await request(getApp()).get('/api/recipes').query({ search: 'Burger' }).set(headers);
    expect(search.body.recipes.map((item: { name: string }) => item.name)).toEqual(['Zesty Burger']);

    const category = await request(getApp()).get('/api/recipes').query({ category: 'pizza' }).set(headers);
    expect(category.body.recipes).toHaveLength(1);
    expect(category.body.recipes[0].name).toBe('Chicken Pizza');

    const veg = await request(getApp()).get('/api/recipes').query({ diet: 'veg' }).set(headers);
    expect(veg.body.recipes.every((item: { isVeg: boolean }) => item.isVeg)).toBe(true);
    expect(veg.body.total).toBe(2);

    const nonVeg = await request(getApp()).get('/api/recipes').query({ diet: 'non-veg' }).set(headers);
    expect(nonVeg.body.recipes).toHaveLength(1);
    expect(nonVeg.body.recipes[0].isVeg).toBe(false);

    const cheap = await request(getApp()).get('/api/recipes').query({ maxPrice: 100 }).set(headers);
    expect(cheap.body.recipes.map((item: { name: string }) => item.name)).toEqual(['Avocado Salad']);

    const year = await request(getApp()).get('/api/recipes').query({ date: 'year' }).set(headers);
    expect(year.body.recipes.some((item: { name: string }) => item.name === 'Zesty Burger')).toBe(true);
    expect(year.body.recipes.some((item: { name: string }) => item.name === 'Avocado Salad')).toBe(false);
  });

  it('sorts A–Z, Z–A, newest/oldest, and by price', async () => {
    const headers = await adminAuth();
    const names = async (sort: string) => {
      const res = await request(getApp()).get('/api/recipes').query({ sort, limit: 10 }).set(headers);
      return res.body.recipes.map((item: { name: string }) => item.name);
    };

    expect(await names('name_asc')).toEqual(['Avocado Salad', 'Chicken Pizza', 'Zesty Burger']);
    expect(await names('name_desc')).toEqual(['Zesty Burger', 'Chicken Pizza', 'Avocado Salad']);
    expect(await names('price_asc')).toEqual(['Avocado Salad', 'Zesty Burger', 'Chicken Pizza']);
    expect(await names('price_desc')).toEqual(['Chicken Pizza', 'Zesty Burger', 'Avocado Salad']);
    expect(await names('date_newest')).toEqual(['Zesty Burger', 'Chicken Pizza', 'Avocado Salad']);
    expect(await names('date_oldest')).toEqual(['Avocado Salad', 'Chicken Pizza', 'Zesty Burger']);
  });

  it('GET /api/recipes/:id returns kitchen-matched detail', async () => {
    const headers = await adminAuth();
    const list = await request(getApp()).get('/api/recipes').query({ search: 'Zesty' }).set(headers);
    const id = list.body.recipes[0].id;
    const res = await request(getApp()).get(`/api/recipes/${id}`).set(headers);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Zesty Burger');
    expect(res.body.ingredients.length).toBeGreaterThan(0);
    expect(res.body.assemblyWorkflow.length).toBeGreaterThan(0);
  });

  it('GET /api/recipes/:id/image is public and returns jpeg bytes', async () => {
    const headers = await adminAuth();
    const list = await request(getApp()).get('/api/recipes').query({ search: 'Avocado' }).set(headers);
    const id = list.body.recipes[0].id;
    const res = await request(getApp()).get(`/api/recipes/${id}/image`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/image\/jpeg/);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('admin can create, update, and delete a recipe', async () => {
    const headers = await adminAuth();
    const created = await request(getApp()).post('/api/recipes').set(headers).send({
      name: 'IT Pasta',
      description: 'Integration pasta dish',
      category: 'pasta',
      priceRegular: 180,
      prepTime: '5 min',
      cookTime: '12 min',
      serving: 1,
      isVeg: true,
      ingredients: 'pasta\nsauce',
      preparation: 'boil\ntoss',
      note: 'test',
      sauce: 'Tomato',
      filling: 'none',
    });
    expect(created.status).toBe(201);
    const id = created.body.recipe.id;

    const updated = await request(getApp()).put(`/api/recipes/${id}`).set(headers).send({
      name: 'IT Pasta Updated',
      description: 'Updated pasta dish',
      category: 'pasta',
      priceRegular: 190,
      prepTime: '5 min',
      cookTime: '12 min',
      serving: 1,
      isVeg: true,
      ingredients: 'pasta\nsauce',
      preparation: 'boil\ntoss',
      note: 'updated',
      sauce: 'Tomato',
      filling: 'none',
    });
    expect(updated.status).toBe(200);
    expect(updated.body.recipe.name).toBe('IT Pasta Updated');
    expect(updated.body.recipe.price).toBe(190);

    const deleted = await request(getApp()).delete(`/api/recipes/${id}`).set(headers);
    expect(deleted.status).toBe(200);

    const missing = await request(getApp()).get(`/api/recipes/${id}`).set(headers);
    expect(missing.status).toBe(404);
  });

  it('rejects recipe writes without an admin token', async () => {
    const res = await request(getApp()).post('/api/recipes').send({ name: 'Nope' });
    expect(res.status).toBe(401);
  });
});
