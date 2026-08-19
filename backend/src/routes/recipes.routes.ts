import { NextFunction, Request, Response, Router } from 'express';
import {
  createRecipe,
  deleteRecipe,
  getRecipe,
  getRecipeImage,
  listCategories,
  listRecipes,
  updateRecipe,
} from '../controllers/recipes.controller';
import { requireAdmin, requireAuth } from '../middleware/auth';

type Handler = (req: Request, res: Response) => Promise<void>;

function wrap(handler: Handler) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}

export const recipesRouter = Router();

recipesRouter.get('/', requireAuth, wrap(listRecipes));
recipesRouter.get('/categories', requireAuth, wrap(listCategories));
recipesRouter.post('/', requireAuth, requireAdmin, wrap(createRecipe));
recipesRouter.get('/:id/image', wrap(getRecipeImage));
recipesRouter.get('/:id', requireAuth, wrap(getRecipe));
recipesRouter.put('/:id', requireAuth, requireAdmin, wrap(updateRecipe));
recipesRouter.delete('/:id', requireAuth, requireAdmin, wrap(deleteRecipe));
