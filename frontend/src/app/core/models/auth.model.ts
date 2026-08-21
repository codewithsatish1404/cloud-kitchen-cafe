export type UserRole = 'ADMIN' | 'WORKER';
export type UserStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'DEACTIVATED';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export interface AuthResponse {
  user: AuthUser;
}

export interface WorkerAccount {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  createdAt?: string;
}

export interface AnalyticsPayload {
  period: string;
  totalRevenue: number;
  orderCount: number;
  totalItemsSold: number;
  aov: number;
  recipeCount: number;
  customerCount: number;
  saleGrowthPercent: number | null;
  ordersGrowthPercent: number | null;
  series: { label: string; revenue: number; orders: number }[];
  topRecipes: TopRecipeItem[];
  categoryPerformance: { category: string; revenue: number; orders: number; percent: number }[];
  peakHours: { hour: number; label: string; orders: number }[];
  verifiedSales: VerifiedSaleItem[];
  itemsByCategory?: {
    daily: CategorySoldBucket[];
    weekly: CategorySoldBucket[];
    monthly: CategorySoldBucket[];
  };
}

export interface TopRecipeItem {
  id: string;
  name: string;
  category: string;
  orders: number;
  itemsSold: number;
  unitPrice: number;
  revenue: number;
  percent: number;
  imageUrl: string;
}

export interface CategorySoldRow {
  category: string;
  itemsSold: number;
  revenue: number;
  orders: number;
}

export interface CategorySoldBucket {
  key: string;
  label: string;
  rows: CategorySoldRow[];
}

export interface VerifiedSaleItem {
  id: string;
  recipeName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  revenue: number;
  type: 'ADD' | 'REMOVE';
  submittedByName: string;
  verifiedAt: string;
  status: string;
}

export interface PendingSale {
  id: string;
  recipeId: string;
  recipeName: string;
  category: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  revenue: number;
  size: 'regular' | 'large';
  type: 'ADD' | 'REMOVE';
  submittedByName: string;
  createdAt: string;
}

export interface ChecklistItemRecord {
  id: string;
  label: string;
  detail?: string;
  checked: boolean;
}

export interface ChecklistRecord {
  id: string;
  submittedByName: string;
  sectionId: 'daily' | 'weekly' | 'monthly';
  sectionTitle: string;
  items: ChecklistItemRecord[];
  createdAt: string;
}

export interface RecipeWritePayload {
  name: string;
  description: string;
  category: string;
  priceRegular: number;
  priceLarge?: number | null;
  prepTime: string;
  cookTime: string;
  serving: number;
  isVeg: boolean;
  ingredients: string;
  preparation: string;
  note: string;
  sauce: string;
  filling: string;
  image?: string;
}
