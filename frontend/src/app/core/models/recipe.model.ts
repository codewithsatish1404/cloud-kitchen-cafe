export interface RecipeCategory {
  value: string;
  count: number;
}

export interface RecipeListItem {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number | null;
  prices?: { regular: number | null; large: number | null };
  hasLargePrice?: boolean;
  prepTime: string;
  cookTime: string;
  isVeg: boolean;
  imageUrl: string;
}

export interface KitchenOption {
  name: string;
  details: string[];
  ingredients?: string[];
  making?: string[];
}

export interface WorkflowStep {
  title: string;
  detail: string;
}

export interface RecipeDetail extends RecipeListItem {
  serving: number;
  ingredients: string[];
  preparation: string[];
  note: string;
  recipeSauce: string;
  recipeFilling: string;
  sources?: { sauce?: string; filling?: string };
  hasImage?: boolean;
  createdAt?: string;
  updatedAt?: string;
  sauceProcess: KitchenOption | null;
  fillingProcess: KitchenOption | null;
  assemblyWorkflow: WorkflowStep[];
  tips: string[];
}

export interface KitchenStation {
  category: string;
  sauces: KitchenOption[];
  fillings: KitchenOption[];
  assembly: WorkflowStep[];
  hasSauceGuide: boolean;
  hasFillingGuide: boolean;
  notes: string[];
}

export interface RecipeListResponse {
  recipes: RecipeListItem[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export type DietFilter = 'all' | 'veg' | 'non-veg';
export type PriceFilter = 'all' | 'under-100' | '100-200' | '200-300' | '300-plus';
export type DateFilter = 'all' | '7d' | '30d' | 'year';
export type SortFilter = 'name_asc' | 'name_desc' | 'price_asc' | 'price_desc' | 'date_newest' | 'date_oldest';

export interface RecipeQuery {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  diet?: DietFilter;
  minPrice?: number;
  maxPrice?: number;
  date?: DateFilter;
  sort?: SortFilter;
}
