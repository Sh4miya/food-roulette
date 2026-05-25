import type { MealOption, OrderRecord, PriceTier, Recommendation, Restaurant, UserPreferences } from '../types/food';

export const priceOrder: PriceTier[] = ['$', '$$', '$$$', '$$$$'];

export const defaultPreferences: UserPreferences = {
  cravings: ['comfort'],
  dietaryTags: [],
  dislikes: [],
  minPrice: '$',
  maxPrice: '$$$',
};

const normalize = (value: string) => value.trim().toLowerCase();
const tokens = (values: string[]) => values.map(normalize).filter(Boolean);

export function splitTags(value: string): string[] {
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

export function isPriceInRange(price: PriceTier, min: PriceTier, max: PriceTier): boolean {
  const priceIndex = priceOrder.indexOf(price);
  const minIndex = priceOrder.indexOf(min);
  const maxIndex = priceOrder.indexOf(max);
  return priceIndex >= Math.min(minIndex, maxIndex) && priceIndex <= Math.max(minIndex, maxIndex);
}

export function mealMatchesPreferences(meal: MealOption, preferences: UserPreferences): boolean {
  if (!isPriceInRange(meal.priceTier, preferences.minPrice, preferences.maxPrice)) {
    return false;
  }

  const haystack = [
    meal.name,
    meal.description,
    meal.cuisine,
    meal.priceTier,
    ...meal.dietaryTags,
    ...meal.ingredients,
    ...meal.bestFor,
  ]
    .map(normalize)
    .join(' ');

  const dislikes = tokens(preferences.dislikes);
  if (dislikes.some((dislike) => haystack.includes(dislike))) {
    return false;
  }

  const requiredTags = tokens(preferences.dietaryTags);
  const mealTags = tokens(meal.dietaryTags);
  return requiredTags.every((tag) => mealTags.includes(tag));
}

export function scoreMeal(
  meal: MealOption,
  restaurant: Restaurant,
  preferences: UserPreferences,
  history: OrderRecord[] = [],
): { score: number; reasons: string[] } {
  const cravings = tokens(preferences.cravings);
  const dietary = tokens(preferences.dietaryTags);
  const recentMeals = history.slice(0, 5).map((order) => normalize(order.mealName));
  const reasons: string[] = [];
  let score = 10;

  const cuisineHit = cravings.some((craving) => normalize(meal.cuisine).includes(craving));
  if (cuisineHit) {
    score += 20;
    reasons.push(`Matches your ${meal.cuisine} craving.`);
  }

  const bestForHits = meal.bestFor.filter((tag) => cravings.includes(normalize(tag)));
  if (bestForHits.length > 0) {
    score += bestForHits.length * 10;
    reasons.push(`Fits the mood: ${bestForHits.join(', ')}.`);
  }

  const ingredientHits = meal.ingredients.filter((ingredient) => cravings.some((craving) => normalize(ingredient).includes(craving)));
  if (ingredientHits.length > 0) {
    score += ingredientHits.length * 6;
    reasons.push(`Includes craved ingredient${ingredientHits.length > 1 ? 's' : ''}: ${ingredientHits.join(', ')}.`);
  }

  if (dietary.length > 0) {
    score += dietary.length * 12;
    reasons.push(`Covers dietary tag${dietary.length > 1 ? 's' : ''}: ${dietary.join(', ')}.`);
  }

  if (meal.priceTier === preferences.minPrice) {
    score += 5;
    reasons.push(`Sits at the friendly ${meal.priceTier} end of your budget.`);
  } else {
    reasons.push(`Price ${meal.priceTier} is inside your selected range.`);
  }

  if (meal.prepTimeMinutes <= 15) {
    score += 6;
    reasons.push(`Fast pick: about ${meal.prepTimeMinutes} minutes.`);
  }

  if (!recentMeals.includes(normalize(meal.name))) {
    score += 8;
    reasons.push('Keeps your recent order history varied.');
  } else {
    score -= 8;
    reasons.push('You chose this recently, so it got a small variety penalty.');
  }

  reasons.push(`Available from ${restaurant.name} in ${restaurant.neighborhood}.`);
  return { score, reasons };
}

export function getMealCandidates(restaurants: Restaurant[], preferences: UserPreferences): Array<{ restaurant: Restaurant; meal: MealOption }> {
  return restaurants.flatMap((restaurant) =>
    restaurant.meals
      .filter((meal) => mealMatchesPreferences(meal, preferences))
      .map((meal) => ({ restaurant, meal })),
  );
}

export function recommendMeal(input: {
  preferences: UserPreferences;
  restaurants: Restaurant[];
  history?: OrderRecord[];
  random?: () => number;
}): Recommendation | null {
  const candidates = getMealCandidates(input.restaurants, input.preferences);
  if (candidates.length === 0) {
    return null;
  }

  const random = input.random ?? Math.random;
  const ranked = candidates
    .map(({ restaurant, meal }) => {
      const scored = scoreMeal(meal, restaurant, input.preferences, input.history ?? []);
      return {
        id: `${restaurant.id}:${meal.id}`,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        meal,
        score: scored.score + random(),
        reasons: scored.reasons,
      } satisfies Recommendation;
    })
    .sort((a, b) => b.score - a.score);

  return ranked[0];
}
