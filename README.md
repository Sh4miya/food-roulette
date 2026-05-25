# Food Roulette

A functional React + TypeScript MVP that helps users pick one concrete meal from seeded restaurant options.

## MVP features

- Preference inputs for cuisines/cravings, dietary tags, dislikes, and price range
- Seeded demo restaurants and meal options so the app works on first load
- Quick custom meal add flow
- Rule-based `Pick My Meal` recommendation with explanation reasons
- Theoretical order confirmation
- Confirmed order history persisted in `localStorage`
- Actionable no-candidate fallback when filters are too strict
- Unit tests for filtering, reasons, fallback, and persistence sanity

## Setup

```bash
npm install
npm run dev
```

The dev server starts on `http://127.0.0.1:5173` by default.

## Useful commands

```bash
npm run test    # run Vitest recommendation/localStorage tests
npm run build   # type-check and create a production build
npm run preview # preview the production build locally
```

## Structure

- `src/ui` — React UI and presentation styles
- `src/domain` — Food roulette recommendation rules
- `src/data` — Seed restaurants/meals
- `src/types` — Shared TypeScript domain types
- `tests` — MVP quality gate coverage
