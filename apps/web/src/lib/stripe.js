// apps/web/src/lib/stripe.js
'use client';
import { loadStripe } from '@stripe/stripe-js';

let promise;
export function getStripe() {
  if (!promise) promise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');
  return promise;
}

// Payment form styled to match the site
export const stripeAppearance = {
  theme: 'stripe',
  variables: {
    colorPrimary: '#13233a',
    colorText: '#13233a',
    colorTextSecondary: '#5b6675',
    colorDanger: '#b4232c',
    colorBackground: '#ffffff',
    borderRadius: '8px',
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    spacingUnit: '4px',
  },
  rules: {
    '.Input': { border: '1px solid #dce1de', boxShadow: 'none' },
    '.Input:focus': { border: '1px solid #13233a', boxShadow: 'none' },
    '.Tab': { border: '1px solid #dce1de', boxShadow: 'none' },
    '.Tab--selected': { border: '1px solid #13233a', boxShadow: 'none' },
  },
};
