// apps/api/src/services/seedService.js
// Fills the marketplace with demo data (users, listings with matching photos, orders, reviews,
// a case and reports), and removes it again. Everything is marked isSeed: true.
import cloudinary from '../config/cloudinary.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Listing from '../models/Listing.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import Dispute from '../models/Dispute.js';
import Report from '../models/Report.js';
import { calcAmounts } from '../utils/money.js';
import { recalcRating } from './reviewService.js';
import { DEMO_DOMAIN, DEMO_PASSWORD, LISTINGS, ORDERS, PEOPLE, REVIEW_TEXT, SELLER_REVIEW_TEXT } from './seedData.js';

const SEED_FOLDER = 'qup-market/seed';
const DAY = 24 * 60 * 60 * 1000;
const ago = (days, hours = 0) => new Date(Date.now() - days * DAY - hours * 60 * 60 * 1000);
const pick = (arr, i) => arr[i % arr.length];

// One job at a time; the admin page polls this
const state = { running: false, action: null, log: [], startedAt: null, finishedAt: null, error: null };

export function seedStatus() {
  return { ...state, log: state.log.slice(-40), imageSource: imageSource() };
}

function log(line) {
  state.log.push(`${new Date().toLocaleTimeString('en-GB')}  ${line}`);
}

export function imageSource() {
  return process.env.PEXELS_API_KEY ? 'pexels' : 'openverse';
}

export async function seedCounts() {
  const q = { isSeed: true };
  const [users, listings, orders, reviews, disputes, reports] = await Promise.all([
    User.countDocuments(q),
    Listing.countDocuments(q),
    Order.countDocuments(q),
    Review.countDocuments(q),
    Dispute.countDocuments(q),
    Report.countDocuments(q),
  ]);
  return { users, listings, orders, reviews, disputes, reports };
}

// ---------- photos ----------

async function searchPhotos(query, count) {
  if (process.env.PEXELS_API_KEY) {
    const res = await fetch(
      `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${count + 2}&orientation=portrait`,
      { headers: { Authorization: process.env.PEXELS_API_KEY } }
    );
    if (!res.ok) throw new Error(`Pexels ${res.status}`);
    const json = await res.json();
    return (json.photos || []).slice(0, count).map((p) => p.src.large2x || p.src.large);
  }
  // Openverse: public-domain images only (no credit line needed)
  const res = await fetch(
    `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&license=cc0,pdm&page_size=${count + 4}&mature=false`,
    { headers: { 'User-Agent': 'QupMarketSeed/1.0 (market.qupda.com)' } }
  );
  if (!res.ok) throw new Error(`Openverse ${res.status}`);
  const json = await res.json();
  return (json.results || []).filter((r) => r.url && /\.(jpe?g|png|webp)(\?|$)/i.test(r.url)).slice(0, count).map((r) => r.url);
}

async function uploadFromUrl(url) {
  const r = await cloudinary.uploader.upload(url, {
    folder: SEED_FOLDER,
    resource_type: 'image',
    transformation: [{ width: 1600, height: 2000, crop: 'limit', quality: 'auto' }],
  });
  return { url: r.secure_url, publicId: r.public_id, width: r.width, height: r.height };
}

async function photosFor(query, count) {
  try {
    const urls = await searchPhotos(query, count);
    const images = [];
    for (const u of urls) {
      try {
        images.push(await uploadFromUrl(u));
      } catch (err) {
        log(`  photo skipped (${err.message})`);
      }
    }
    return images;
  } catch (err) {
    log(`  photo search failed for “${query}”: ${err.message}`);
    return [];
  }
}

// ---------- seed ----------

export function startSeed() {
  if (state.running) throw Object.assign(new Error('A demo data job is already running'), { status: 409, expose: true });
  if (env.stripeMode === 'live' && process.env.ALLOW_SEED !== 'true') {
    throw Object.assign(new Error('Demo data is turned off with live payments. Set ALLOW_SEED=true to allow it.'), { status: 403, expose: true });
  }
  Object.assign(state, { running: true, action: 'seed', log: [], startedAt: new Date(), finishedAt: null, error: null });
  runSeed()
    .catch((err) => {
      state.error = err.message;
      log(`❌ ${err.message}`);
    })
    .finally(() => {
      state.running = false;
      state.finishedAt = new Date();
    });
}

async function runSeed() {
  if ((await seedCounts()).listings > 0) throw new Error('Demo data already exists. Remove it first.');
  log(`Photos from ${imageSource() === 'pexels' ? 'Pexels' : 'Openverse (public domain)'}`);

  // Users
  const users = {};
  for (const [i, p] of PEOPLE.entries()) {
    const user = await User.create({
      name: p.name,
      email: `${p.key}@${DEMO_DOMAIN}`,
      password: DEMO_PASSWORD,
      country: 'NO',
      isSeed: true,
      ...(p.seller && {
        stripe: { accountId: `acct_demo_${p.key}`, detailsSubmitted: true, chargesEnabled: true, payoutsEnabled: true },
      }),
    });
    await User.collection.updateOne({ _id: user._id }, { $set: { createdAt: ago(60 + i * 9), updatedAt: ago(5) } });
    users[p.key] = user;
  }
  log(`Created ${PEOPLE.length} demo users`);

  // Listings with photos
  const soldIndexes = new Set(ORDERS.map((o) => o[0]));
  const listings = [];
  for (const [i, [sellerKey, title, category, condition, priceKr, shippingKr, pickup, query, description]] of LISTINGS.entries()) {
    const sold = soldIndexes.has(i);
    const images = await photosFor(query, sold ? 1 : 2);
    if (!images.length && !sold) {
      log(`  skipped “${title}” (no photo)`);
      listings.push(null);
      continue;
    }
    const seller = users[sellerKey];
    const publishedAt = ago(1 + ((i * 7) % 28), i % 12);
    const listing = await Listing.create({
      seller: seller._id,
      title,
      description,
      priceOre: priceKr * 100,
      category,
      condition,
      images,
      city: PEOPLE.find((p) => p.key === sellerKey).city,
      shipping: { offered: shippingKr !== null, priceOre: (shippingKr || 0) * 100 },
      pickup,
      status: 'active',
      publishedAt,
      views: 15 + ((i * 37) % 240),
      isSeed: true,
    });
    await Listing.collection.updateOne({ _id: listing._id }, { $set: { createdAt: publishedAt, updatedAt: publishedAt } });
    listings.push(listing);
    log(`Listed “${title}” (${images.length} photo${images.length === 1 ? '' : 's'})`);
  }

  // Orders, reviews and a case
  let orderCount = 0;
  for (const [n, [idx, buyerKey, status, daysAgo, delivery, buyerStars, sellerStars]] of ORDERS.entries()) {
    const listing = listings[idx];
    if (!listing) continue;
    const buyer = users[buyerKey];
    const seller = await User.findById(listing.seller);
    const shippingOre = delivery === 'shipping' ? listing.shipping.priceOre : 0;
    const amounts = calcAmounts({ itemOre: listing.priceOre, shippingOre });
    const paidAt = ago(daysAgo, 3);
    const shippedAt = ['shipped', 'completed', 'disputed'].includes(status) ? ago(daysAgo - 1 > 0 ? daysAgo - 1 : 0.5) : undefined;
    const completedAt = status === 'completed' ? ago(Math.max(0.2, daysAgo - 3)) : undefined;

    const order = await Order.create({
      buyer: buyer._id,
      seller: seller._id,
      listing: listing._id,
      snapshot: { title: listing.title, imageUrl: listing.images[0]?.url, priceOre: listing.priceOre, condition: listing.condition },
      delivery,
      shippingAddress:
        delivery === 'shipping'
          ? { name: buyer.name, line1: `Storgata ${10 + n}`, postalCode: '0155', city: PEOPLE.find((p) => p.key === buyerKey).city, country: 'NO' }
          : undefined,
      amounts,
      status,
      stripe: { paymentIntentId: `pi_demo_${n}`, chargeId: `ch_demo_${n}`, ...(status === 'completed' && { transferId: `tr_demo_${n}` }) },
      tracking: shippedAt && delivery === 'shipping' ? { carrier: 'Posten / Bring', number: `70712345${String(100000 + n * 7919)}` } : undefined,
      paidAt,
      shippedAt,
      completedAt,
      autoReleaseAt: status === 'shipped' ? new Date(Date.now() + 30 * DAY) : undefined, // jobs skip demo orders anyway
      events: [{ type: 'created', by: 'buyer', at: paidAt }, { type: 'paid', by: 'stripe', at: paidAt }],
      isSeed: true,
    });
    await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt: paidAt, updatedAt: completedAt || shippedAt || paidAt } });
    await Listing.updateOne({ _id: listing._id }, { $set: { status: 'sold', reservedOrder: order._id } });
    orderCount += 1;

    if (status === 'completed') {
      const revealAt = new Date((completedAt || new Date()).getTime() + 14 * DAY);
      for (const [from, to, role, stars, text] of [
        [buyer, seller, 'buyer', buyerStars, pick(REVIEW_TEXT[buyerStars] || REVIEW_TEXT[5], n)],
        [seller, buyer, 'seller', sellerStars, pick(SELLER_REVIEW_TEXT, n)],
      ]) {
        const review = await Review.create({
          order: order._id,
          reviewer: from._id,
          reviewee: to._id,
          role,
          rating: stars,
          text,
          visible: true,
          visibleAt: completedAt,
          revealAt,
          snapshot: { title: listing.title, imageUrl: listing.images[0]?.url },
          isSeed: true,
          ...(role === 'buyer' && stars === 4 && { reply: { text: 'Thanks for the honest review!', at: completedAt } }),
        });
        await Review.collection.updateOne({ _id: review._id }, { $set: { createdAt: completedAt } });
      }
    }

    if (status === 'disputed') {
      await Dispute.create({
        order: order._id,
        buyer: buyer._id,
        seller: seller._id,
        reason: 'not_as_described',
        previousOrderStatus: 'shipped',
        sellerRespondBy: new Date(Date.now() + 2 * DAY),
        messages: [
          { author: buyer._id, role: 'buyer', text: 'The jacket has a tear by the left pocket that wasn’t in the photos.', at: ago(daysAgo - 2) },
          { author: seller._id, role: 'seller', text: 'So sorry, I didn’t notice it. Would a partial refund of 300 kr work for you?', at: ago(daysAgo - 2.5) },
        ],
        isSeed: true,
      });
    }
  }
  log(`Created ${orderCount} demo orders with reviews and one open case`);

  // Two open reports for the admin desk
  const reportable = [listings[10], listings[18]].filter(Boolean);
  for (const [i, l] of reportable.entries()) {
    await Report.create({
      listing: l._id,
      seller: l.seller,
      reporter: users[i ? 'ola' : 'kari']._id,
      reason: i ? 'wrong_category' : 'counterfeit',
      text: i ? 'Should be in Sports, not Kids?' : 'The brand logo looks fake on the second photo.',
      isSeed: true,
    });
  }
  log(`Created ${reportable.length} open reports`);

  await Promise.all(Object.values(users).map((u) => recalcRating(u._id)));
  log('✅ Demo data ready');
}

// ---------- clear ----------

export function startClear() {
  if (state.running) throw Object.assign(new Error('A demo data job is already running'), { status: 409, expose: true });
  Object.assign(state, { running: true, action: 'clear', log: [], startedAt: new Date(), finishedAt: null, error: null });
  runClear()
    .catch((err) => {
      state.error = err.message;
      log(`❌ ${err.message}`);
    })
    .finally(() => {
      state.running = false;
      state.finishedAt = new Date();
    });
}

async function runClear() {
  const q = { isSeed: true };
  const r = await Promise.all([
    Report.deleteMany(q),
    Dispute.deleteMany(q),
    Review.deleteMany(q),
    Order.deleteMany(q),
    Listing.deleteMany(q),
    User.deleteMany(q),
  ]);
  log(`Removed ${r[5].deletedCount} users, ${r[4].deletedCount} listings, ${r[3].deletedCount} orders, ${r[2].deletedCount} reviews`);
  try {
    await cloudinary.api.delete_resources_by_prefix(`${SEED_FOLDER}/`);
    log('Removed demo photos from Cloudinary');
  } catch (err) {
    log(`Photos not removed: ${err.message}`);
  }
  log('✅ Demo data removed');
}
