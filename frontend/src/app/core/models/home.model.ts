export interface HomeCategory {
  value: string;
  count: number;
}

export interface HomeHighlight {
  id: string;
  name: string;
  description: string;
  category: string;
  prepTime: string;
  cookTime: string;
  isVeg: boolean;
  imageUrl: string;
}

export interface HomeStation {
  category: string;
  focus: string;
  hasSauce: boolean;
  hasFilling: boolean;
  stepCount: number;
  itemCount: number;
}

export interface HomeMenuBoard {
  key: 'featured' | 'popular' | 'bestsellers' | 'specials';
  kicker: string;
  title: string;
  intro: string;
  tone: string;
  items: HomeHighlight[];
}

export interface HomeSnapshot {
  recipeCount: number;
  vegCount: number;
  nonVegCount: number;
  stationCount: number;
  categoryCount: number;
  featured: HomeHighlight[];
  popular: HomeHighlight[];
  bestsellers: HomeHighlight[];
  specials: HomeHighlight[];
  stations: HomeStation[];
}
