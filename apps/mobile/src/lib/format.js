// apps/mobile/src/lib/format.js
export function formatPrice(ore) {
  if (ore == null) return '';
  const kr = Math.round(ore / 100);
  return `${kr.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0kr`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function formatDate(d) {
  if (!d) return '';
  const x = new Date(d);
  return `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
}

export function timeAgo(d) {
  if (!d) return '';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days} d ago`;
  return formatDate(d);
}

export const CATEGORY_LABELS = {
  electronics: 'Electronics',
  furniture: 'Furniture',
  clothing: 'Clothing',
  sports: 'Sports',
  'home-garden': 'Home & garden',
  kids: 'Kids',
  hobby: 'Hobby',
  'vehicles-parts': 'Vehicle parts',
  'books-media': 'Books & media',
  other: 'Other',
};

export const CONDITION_LABELS = {
  new: 'New',
  'like-new': 'Like new',
  good: 'Good',
  fair: 'Fair',
  'for-parts': 'For parts',
};
