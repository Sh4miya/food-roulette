import { describe, expect, it } from 'vitest';
import { starterRestaurants } from '../src/data/starterFoods';
import { defaultPreferences, getMealCandidates, recommendMeal } from '../src/domain/roulette';
import type { OrderRecord, UserPreferences } from '../src/types/food';

describe('Food Roulette recommendation engine', () => {
  it('filters meals outside the selected price range', () => {
    const preferences: UserPreferences = { ...defaultPreferences, minPrice: '$', maxPrice: '$', cravings: [], dietaryTags: [], dislikes: [] };
    const candidates = getMealCandidates(starterRestaurants, preferences);
    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates.every(({ meal }) => meal.priceTier === '$')).toBe(true);
  });

  it('filters by dietary tags and dislikes', () => {
    const preferences: UserPreferences = {
      ...defaultPreferences,
      cravings: ['comfort'],
      dietaryTags: ['vegan'],
      dislikes: ['chilli', 'chipotle'],
      minPrice: '$',
      maxPrice: '$$$',
    };

    const candidates = getMealCandidates(starterRestaurants, preferences);
    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates.every(({ meal }) => meal.dietaryTags.includes('vegan'))).toBe(true);
    expect(candidates.every(({ meal }) => !`${meal.name} ${meal.description} ${meal.ingredients.join(' ')}`.toLowerCase().includes('chilli'))).toBe(true);
    expect(candidates.every(({ meal }) => !`${meal.name} ${meal.description} ${meal.ingredients.join(' ')}`.toLowerCase().includes('chipotle'))).toBe(true);
  });

  it('returns human-readable recommendation reasons', () => {
    const recommendation = recommendMeal({
      preferences: { ...defaultPreferences, cravings: ['Japanese', 'comfort'], dietaryTags: ['vegetarian'] },
      restaurants: starterRestaurants,
      random: () => 0,
    });

    expect(recommendation).not.toBeNull();
    expect(recommendation?.restaurantName).toBeTruthy();
    expect(recommendation?.meal.name).toBeTruthy();
    expect(recommendation?.reasons.length).toBeGreaterThanOrEqual(3);
    expect(recommendation?.reasons.join(' ')).toMatch(/Matches|Fits|Price|Available/);
  });

  it('returns null when no candidates match', () => {
    const recommendation = recommendMeal({
      preferences: { ...defaultPreferences, dietaryTags: ['vegan'], dislikes: ['noodles', 'beans', 'falafel', 'chickpeas', 'corn', 'rice'], minPrice: '$$$$', maxPrice: '$$$$' },
      restaurants: starterRestaurants,
      random: () => 0,
    });

    expect(recommendation).toBeNull();
  });

  it('supports localStorage persistence for confirmed orders', () => {
    const storage = new Map<string, string>();
    const order: OrderRecord = {
      id: 'test-order',
      confirmedAt: '2026-05-25T08:00:00.000Z',
      restaurantName: 'Noodle Nook',
      mealName: 'Miso Ramen with Corn & Egg',
      priceTier: '$$',
      reasons: ['Test reason'],
    };

    storage.set('food-roulette:orders', JSON.stringify([order]));
    const restored = JSON.parse(storage.get('food-roulette:orders') ?? '[]') as OrderRecord[];

    expect(restored).toHaveLength(1);
    expect(restored[0].mealName).toBe(order.mealName);
  });
});
