import { Request, Response } from 'express';
import { Method } from '../models/Method';
import { isBlankKitchenField, parseAssemblyWorkflow, parseOptionCards } from '../utils/kitchen';

export async function listKitchenMethods(_req: Request, res: Response): Promise<void> {
  const methods = await Method.find()
    .select('category sauce fillings method')
    .sort({ category: 1 })
    .lean()
    .maxTimeMS(8000);

  res.json({
    stations: methods.map((item) => ({
      category: item.category,
      sauces: parseOptionCards(item.sauce),
      fillings: parseOptionCards(item.fillings),
      assembly: parseAssemblyWorkflow(item.method),
      hasSauceGuide: !isBlankKitchenField(item.sauce),
      hasFillingGuide: !isBlankKitchenField(item.fillings),
      notes: typeof item.method === 'string' ? item.method.split('\n').filter((line) => line.trim().startsWith('✔')).map((line) => line.replace(/^[✔\s]+/, '').trim()).slice(0, 6) : [],
    })),
  });
}
