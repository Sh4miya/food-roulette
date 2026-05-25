export type PriceTier = '$' | '$$' | '$$$' | '$$$$';

export interface UserPreferences {
  cravings: string[];
  dietaryTags: string[];
  dislikes: string[];
  minPrice: PriceTier;
  maxPrice: PriceTier;
}

export interface MealOption {
  id: string;
  name: string;
  description: string;
  cuisine: string;
  priceTier: PriceTier;
  dietaryTags: string[];
  ingredients: string[];
  bestFor: string[];
  prepTimeMinutes: number;
}

export interface Restaurant {
  id: string;
  name: string;
  neighborhood: string;
  meals: MealOption[];
}

export interface Recommendation {
  id: string;
  restaurantId: string;
  restaurantName: string;
  meal: MealOption;
  score: number;
  reasons: string[];
}

export interface OrderRecord {
  id: string;
  confirmedAt: string;
  restaurantName: string;
  mealName: string;
  priceTier: PriceTier;
  reasons: string[];
}

export interface RecommendationStrategy {
  recommend(input: {
    preferences: UserPreferences;
    restaurants: Restaurant[];
    history?: OrderRecord[];
  }): Recommendation | null;
}
