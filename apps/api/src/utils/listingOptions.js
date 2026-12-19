// apps/api/src/utils/listingOptions.js
export const CATEGORIES = [
  'electronics',
  'furniture',
  'clothing',
  'sports',
  'home-garden',
  'kids',
  'hobby',
  'vehicles-parts',
  'books-media',
  'other',
];

export const CONDITIONS = ['new', 'like-new', 'good', 'fair', 'for-parts'];

export const STATUSES = ['draft', 'active', 'reserved', 'sold', 'removed'];

export const MAX_IMAGES = 8;

// Prices are stored in øre (integer) to avoid floating-point errors. 100 øre = 1 NOK.
export const MIN_PRICE_ORE = 1000; // 10 NOK (Stripe needs a minimum charge)
export const MAX_PRICE_ORE = 10_000_000; // 100 000 NOK
