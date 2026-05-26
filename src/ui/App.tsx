import { useMemo, useState } from 'react';
import { starterRestaurants } from '../data/starterFoods';
import { defaultPreferences, priceOrder, recommendMeal, splitTags } from '../domain/roulette';
import type { OrderRecord, PriceTier, Recommendation, Restaurant, UserPreferences } from '../types/food';

const STORAGE_KEYS = {
  preferences: 'food-roulette:preferences',
  restaurants: 'food-roulette:restaurants',
  orders: 'food-roulette:orders',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function useStoredState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => readStorage(key, fallback));
  const update = (next: T | ((current: T) => T)) => {
    setValue((current) => {
      const resolved = typeof next === 'function' ? (next as (current: T) => T)(current) : next;
      writeStorage(key, resolved);
      return resolved;
    });
  };
  return [value, update] as const;
}

function tagText(values: string[]) {
  return values.join(', ');
}

export function App() {
  const [preferences, setPreferences] = useStoredState<UserPreferences>(STORAGE_KEYS.preferences, defaultPreferences);
  const [restaurants, setRestaurants] = useStoredState<Restaurant[]>(STORAGE_KEYS.restaurants, starterRestaurants);
  const [orders, setOrders] = useStoredState<OrderRecord[]>(STORAGE_KEYS.orders, []);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [fallbackMessage, setFallbackMessage] = useState('');
  const [newMealName, setNewMealName] = useState('');
  const [newRestaurantName, setNewRestaurantName] = useState('');

  const mealCount = useMemo(() => restaurants.reduce((sum, restaurant) => sum + restaurant.meals.length, 0), [restaurants]);

  const updatePreferences = <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => {
    setPreferences((current) => ({ ...current, [key]: value }));
  };

  const pickMeal = () => {
    const next = recommendMeal({ preferences, restaurants, history: orders });
    setRecommendation(next);
    setFallbackMessage(
      next
        ? ''
        : 'No meals matched your current filters. Try widening the price range, removing a dislike, clearing a dietary tag, or adding another meal option below.',
    );
  };

  const confirmOrder = () => {
    if (!recommendation) return;
    const order: OrderRecord = {
      id: `${recommendation.id}:${Date.now()}`,
      confirmedAt: new Date().toISOString(),
      restaurantName: recommendation.restaurantName,
      mealName: recommendation.meal.name,
      priceTier: recommendation.meal.priceTier,
      reasons: recommendation.reasons,
    };
    setOrders((current) => [order, ...current]);
    setRecommendation(null);
  };

  const trimmedNewMealName = newMealName.trim();

  const addQuickMeal = () => {
    const mealName = trimmedNewMealName;
    const restaurantName = newRestaurantName.trim() || 'My Custom Picks';
    if (!mealName) return;

    setRestaurants((current) => {
      const customRestaurant = current.find((restaurant) => restaurant.name.toLowerCase() === restaurantName.toLowerCase());
      const meal = {
        id: `custom-${Date.now()}`,
        name: mealName,
        description: `A custom option for when the roulette scout needs ${mealName}.`,
        cuisine: preferences.cravings[0] || 'Custom',
        priceTier: preferences.minPrice,
        dietaryTags: preferences.dietaryTags,
        ingredients: splitTags(mealName),
        bestFor: preferences.cravings.length ? preferences.cravings : ['custom'],
        prepTimeMinutes: 15,
      };

      if (customRestaurant) {
        return current.map((restaurant) =>
          restaurant.id === customRestaurant.id ? { ...restaurant, meals: [...restaurant.meals, meal] } : restaurant,
        );
      }

      return [
        ...current,
        {
          id: `restaurant-${Date.now()}`,
          name: restaurantName,
          neighborhood: 'Added by you',
          meals: [meal],
        },
      ];
    });

    setNewMealName('');
    setNewRestaurantName('');
  };

  return (
    <main className="app-shell">
      <section className="hero-card">
        <p className="eyebrow">Food Roulette MVP</p>
        <h1>Let dinner pick itself.</h1>
        <p className="lede">
          Set cravings, budget, dietary needs, and sneaky dislikes. Then hit <strong>Pick My Meal</strong> for one concrete order idea with reasons.
        </p>
        <div className="stats-row" aria-label="Food roulette seed data summary">
          <span>{restaurants.length} restaurants</span>
          <span>{mealCount} meals ready</span>
          <span>{orders.length} confirmed orders</span>
        </div>
      </section>

      <section className="panel preferences-panel" aria-labelledby="preferences-heading">
        <div>
          <p className="eyebrow">Your signals</p>
          <h2 id="preferences-heading">Preference inputs</h2>
        </div>
        <label>
          Cuisines / cravings
          <input
            value={tagText(preferences.cravings)}
            onChange={(event) => updatePreferences('cravings', splitTags(event.target.value))}
            placeholder="Japanese, comfort, quick"
          />
        </label>
        <label>
          Dietary tags
          <input
            value={tagText(preferences.dietaryTags)}
            onChange={(event) => updatePreferences('dietaryTags', splitTags(event.target.value))}
            placeholder="vegan, gluten-free, vegetarian"
          />
        </label>
        <label>
          Dislikes / avoid
          <input
            value={tagText(preferences.dislikes)}
            onChange={(event) => updatePreferences('dislikes', splitTags(event.target.value))}
            placeholder="mushroom, egg, spicy"
          />
        </label>
        <div className="price-grid">
          <label>
            Min price
            <select value={preferences.minPrice} onChange={(event) => updatePreferences('minPrice', event.target.value as PriceTier)}>
              {priceOrder.map((price) => <option key={price}>{price}</option>)}
            </select>
          </label>
          <label>
            Max price
            <select value={preferences.maxPrice} onChange={(event) => updatePreferences('maxPrice', event.target.value as PriceTier)}>
              {priceOrder.map((price) => <option key={price}>{price}</option>)}
            </select>
          </label>
        </div>
        <button className="primary-action" type="button" onClick={pickMeal}>Pick My Meal</button>
      </section>

      <section className="panel" aria-live="polite" aria-labelledby="recommendation-heading">
        <p className="eyebrow">Roulette result</p>
        <h2 id="recommendation-heading">Recommendation</h2>
        {recommendation ? (
          <article className="recommendation-card">
            <div>
              <span className="pill">{recommendation.meal.cuisine} · {recommendation.meal.priceTier}</span>
              <h3>{recommendation.meal.name}</h3>
              <p>{recommendation.meal.description}</p>
              <strong>{recommendation.restaurantName}</strong>
            </div>
            <div>
              <h4>Why this wins</h4>
              <ul>
                {recommendation.reasons.map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
            </div>
            <div className="button-row">
              <button type="button" onClick={confirmOrder}>Confirm theoretical order</button>
              <button type="button" className="ghost" onClick={pickMeal}>Re-pick</button>
            </div>
          </article>
        ) : (
          <div className="empty-state">
            <strong>{fallbackMessage || 'No pick yet — the scout is waiting.'}</strong>
            <p>Use the inputs, then press Pick My Meal to get one restaurant + meal recommendation.</p>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="options-heading">
        <p className="eyebrow">Seeded demo data</p>
        <h2 id="options-heading">Restaurant + meal options</h2>
        <div className="add-meal-card">
          <label>
            Restaurant name <span>(optional)</span>
            <input value={newRestaurantName} onChange={(event) => setNewRestaurantName(event.target.value)} placeholder="My Custom Picks" />
          </label>
          <label>
            Meal option
            <input value={newMealName} onChange={(event) => setNewMealName(event.target.value)} placeholder="Add a meal option" />
          </label>
          <button type="button" onClick={addQuickMeal} disabled={!trimmedNewMealName}>Add meal</button>
        </div>
        <div className="restaurant-grid">
          {restaurants.map((restaurant) => (
            <article className="restaurant-card" key={restaurant.id}>
              <h3>{restaurant.name}</h3>
              <p>{restaurant.neighborhood}</p>
              <ul>
                {restaurant.meals.map((meal) => (
                  <li key={meal.id}>
                    <strong>{meal.name}</strong>
                    <span>{meal.cuisine} · {meal.priceTier} · {meal.dietaryTags.join(', ') || 'classic'}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="panel" aria-labelledby="history-heading">
        <p className="eyebrow">localStorage history</p>
        <h2 id="history-heading">Confirmed orders</h2>
        {orders.length === 0 ? (
          <p className="empty-state">Confirmed orders will appear here and survive refresh.</p>
        ) : (
          <ol className="history-list">
            {orders.map((order) => (
              <li key={order.id}>
                <strong>{order.mealName}</strong>
                <span>{order.restaurantName} · {order.priceTier} · {new Date(order.confirmedAt).toLocaleString()}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
