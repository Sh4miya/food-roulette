/* @vitest-environment jsdom */
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../src/ui/App';

describe('Food Roulette rendered MVP', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders preferences, pick flow, confirmation, and persisted history controls', () => {
    render(<App />);

    expect(screen.getByLabelText(/Cuisines \/ cravings/i)).toBeTruthy();
    expect(screen.getByLabelText(/Dietary tags/i)).toBeTruthy();
    expect(screen.getByLabelText(/Dislikes/i)).toBeTruthy();
    expect(screen.getByLabelText(/Min price/i)).toBeTruthy();
    expect(screen.getByLabelText(/Max price/i)).toBeTruthy();
    expect(screen.getByLabelText(/^Restaurant name/i)).toBeTruthy();
    expect(screen.getByLabelText(/^Meal option$/i)).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /Add meal/i }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: /Pick My Meal/i })).toBeTruthy();
    expect(screen.getByText(/Noodle Nook/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Pick My Meal/i }));
    const recommendation = screen.getByRole('heading', { name: /Recommendation/i }).closest('section');
    expect(recommendation).not.toBeNull();
    expect(within(recommendation as HTMLElement).getByText(/Why this wins/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Confirm theoretical order/i }));
    const storedOrders = JSON.parse(window.localStorage.getItem('food-roulette:orders') ?? '[]');
    expect(storedOrders).toHaveLength(1);
    expect(screen.getByRole('heading', { name: /Confirmed orders/i })).toBeTruthy();
  });
});
