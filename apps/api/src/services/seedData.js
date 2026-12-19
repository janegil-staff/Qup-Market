// apps/api/src/services/seedData.js
// Demo marketplace content. Each listing has an image search so its photo matches the title.

export const DEMO_PASSWORD = 'demo-market-2026';
export const DEMO_DOMAIN = 'demo.qupda.com';

// Sellers (with fake "payouts set up") and buyers. Emails are never sent to @demo.qupda.com.
export const PEOPLE = [
  { key: 'ingrid', name: 'Ingrid Solberg', city: 'Oslo', seller: true },
  { key: 'magnus', name: 'Magnus Haugen', city: 'Bergen', seller: true },
  { key: 'sofie', name: 'Sofie Lie', city: 'Trondheim', seller: true },
  { key: 'jonas', name: 'Jonas Berg', city: 'Stavanger', seller: true },
  { key: 'emma', name: 'Emma Dahl', city: 'Tromsø', seller: true },
  { key: 'henrik', name: 'Henrik Moen', city: 'Drammen', seller: true },
  { key: 'nora', name: 'Nora Bakke', city: 'Kristiansand', seller: true },
  { key: 'oskar', name: 'Oskar Strand', city: 'Bodø', seller: true },
  { key: 'kari', name: 'Kari Nilsen', city: 'Oslo' },
  { key: 'ola', name: 'Ola Johansen', city: 'Bergen' },
  { key: 'maja', name: 'Maja Eriksen', city: 'Fredrikstad' },
  { key: 'demo', name: 'Demo Buyer', city: 'Oslo' },
];

// [seller, title, category, condition, priceKr, shippingKr|null (null = no shipping), pickup, image search, description]
export const LISTINGS = [
  ['ingrid', 'Oak dining chairs, set of 2', 'furniture', 'good', 600, 149, true, 'wooden dining chair', 'Solid oak, very sturdy. A few small marks on one leg, see the photos. Smoke-free home.'],
  ['ingrid', 'Rattan floor lamp', 'home-garden', 'like-new', 450, 99, true, 'rattan floor lamp', 'Warm light, cable and switch work perfectly. Bulb included.'],
  ['ingrid', 'Linen bedding, 140×200', 'home-garden', 'good', 250, 59, false, 'linen bedding', 'Washed linen in sand colour. Duvet cover and one pillowcase.'],
  ['magnus', 'Trek hybrid bike, size M', 'sports', 'good', 3200, null, true, 'hybrid bicycle', 'Serviced this autumn: new chain and brake pads. Pickup only in Bergen.'],
  ['magnus', 'Rain jacket, men’s L', 'clothing', 'like-new', 1200, 79, true, 'rain jacket', 'Used one season. Fully waterproof, no tears.'],
  ['magnus', 'Hiking backpack, 45 litres', 'sports', 'good', 700, 99, true, 'hiking backpack', 'Comfortable hip belt, rain cover included.'],
  ['sofie', 'Vintage ceramic teapot', 'home-garden', 'good', 450, 79, true, 'ceramic teapot', 'Hand-made Norwegian ceramics from the 70s. No cracks or chips.'],
  ['sofie', 'Vinyl records, 20 classics', 'books-media', 'good', 900, 119, true, 'vinyl records', 'Rock and pop from the 70s and 80s. All play well. List in the photos.'],
  ['sofie', 'Acoustic guitar with case', 'hobby', 'good', 1500, 199, true, 'acoustic guitar', 'Nice warm sound. New strings, soft case included.'],
  ['jonas', 'PlayStation 5 with two controllers', 'electronics', 'like-new', 3900, 149, true, 'game console controller', 'Disc edition, bought last year. Original box and cables.'],
  ['jonas', 'Noise-cancelling headphones', 'electronics', 'good', 1100, 79, true, 'wireless headphones', 'Battery still lasts about 20 hours. Case and cable included.'],
  ['jonas', 'Mechanical keyboard', 'electronics', 'like-new', 650, 79, false, 'mechanical keyboard', 'Brown switches, white backlight. Barely used.'],
  ['emma', 'Cross-country skis, 190 cm', 'sports', 'good', 900, null, true, 'cross country skis', 'Skin skis, good for touring. Bindings fit NNN boots.'],
  ['emma', 'Wool sweater, women’s M', 'clothing', 'like-new', 550, 59, true, 'wool sweater', 'Hand-knitted in pure wool. Worn twice.'],
  ['emma', 'Camping stove and pot set', 'sports', 'good', 400, 79, true, 'camping stove', 'Gas stove, two pots and a pan. Works perfectly.'],
  ['henrik', 'Ergonomic office chair', 'furniture', 'good', 1400, null, true, 'office chair', 'Adjustable armrests and lumbar support. Pickup in Drammen.'],
  ['henrik', 'Desk lamp, brass', 'home-garden', 'good', 350, 79, true, 'brass desk lamp', 'Classic look, adjustable arm.'],
  ['henrik', 'Espresso machine', 'home-garden', 'good', 1800, 149, true, 'espresso machine', 'Descaled and cleaned. Makes great espresso, milk frother works.'],
  ['nora', 'Children’s balance bike', 'kids', 'good', 300, 99, true, 'balance bike', 'For ages 2–4. Some scratches, works perfectly.'],
  ['nora', 'Wooden toy kitchen', 'kids', 'good', 700, null, true, 'wooden toy kitchen', 'Lots of play left. Pickup in Kristiansand.'],
  ['nora', 'Picture books, bundle of 15', 'books-media', 'good', 200, 79, true, 'children books', 'Norwegian and English picture books.'],
  ['oskar', 'Film camera, 35 mm', 'hobby', 'good', 1300, 79, true, 'film camera', 'Tested with a roll last month. Light meter works.'],
  ['oskar', 'Leather boots, size 43', 'clothing', 'good', 800, 99, true, 'leather boots', 'Resoled last year. Waxed and ready for winter.'],
  ['oskar', 'Fishing rod and reel', 'sports', 'good', 600, 119, true, 'fishing rod', 'Spinning rod, 2.7 m. Reel recently serviced.'],
  // Sold items (used by the demo orders below)
  ['ingrid', 'Hay side table', 'furniture', 'like-new', 1500, 149, true, 'round side table', 'Powder-coated steel, dark green.'],
  ['magnus', 'Running shoes, size 44', 'sports', 'like-new', 700, 79, true, 'running shoes', 'Used for one race.'],
  ['sofie', 'Ceramic vase set', 'home-garden', 'new', 350, 79, true, 'ceramic vase', 'Three vases, never used.'],
  ['jonas', 'Tablet, 10 inch', 'electronics', 'good', 1900, 99, true, 'tablet computer', 'Screen protector since day one.'],
  ['emma', 'Down jacket, women’s S', 'clothing', 'good', 1400, 99, true, 'down jacket', 'Very warm, all zippers work.'],
  ['henrik', 'Bookshelf, white', 'furniture', 'good', 500, null, true, 'white bookshelf', 'Pickup only.'],
  ['nora', 'Baby carrier', 'kids', 'good', 650, 99, true, 'baby carrier', 'Washed and ready.'],
  ['oskar', 'Board games, bundle of 4', 'hobby', 'good', 450, 119, true, 'board games', 'All pieces included.'],
];

// [listing index, buyer, status, days ago (paid), delivery, review stars from buyer, review stars from seller]
export const ORDERS = [
  [24, 'kari', 'completed', 26, 'shipping', 5, 5],
  [25, 'ola', 'completed', 22, 'shipping', 5, 5],
  [26, 'maja', 'completed', 19, 'shipping', 4, 5],
  [27, 'kari', 'completed', 15, 'shipping', 5, 4],
  [28, 'maja', 'disputed', 6, 'shipping', null, null],
  [29, 'ola', 'shipped', 4, 'pickup', null, null],
  [30, 'demo', 'completed', 11, 'shipping', 5, 5],
  [31, 'demo', 'paid', 1, 'shipping', null, null],
];

// Kept as text so seeding needs no extra lookups
export const REVIEW_TEXT = {
  5: ['Exactly as described and well packed. Thank you!', 'Quick to ship and very friendly.', 'Perfect – just like the photos.'],
  4: ['Good item, a little more worn than the photos showed.', 'All fine, shipping took a few days.'],
};
export const SELLER_REVIEW_TEXT = ['Fast payment and easy to deal with.', 'Great buyer, quick to confirm.', 'Smooth sale, thanks!'];
