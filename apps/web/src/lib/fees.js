// apps/web/src/lib/fees.js
// Fee settings come from the API (GET /api/config), so the website always matches the server.

export const DEFAULT_CONFIG = {
  stripeMode: 'test',
  fees: { buyerPercent: 5, buyerFixedOre: 1500, sellerPercent: 0 },
};

export function buyerFee(itemOre, config = DEFAULT_CONFIG) {
  const f = config.fees;
  return Math.round((itemOre * f.buyerPercent) / 100) + f.buyerFixedOre;
}

export function sellerFee(itemOre, config = DEFAULT_CONFIG) {
  return Math.round((itemOre * config.fees.sellerPercent) / 100);
}

export function feeText(config = DEFAULT_CONFIG) {
  const f = config.fees;
  const fixed = f.buyerFixedOre ? `${Math.round(f.buyerFixedOre / 100)} kr` : '';
  return [fixed, f.buyerPercent ? `${f.buyerPercent} %` : ''].filter(Boolean).join(' + ');
}
