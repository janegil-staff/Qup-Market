// apps/api/src/utils/money.js
import { env } from '../config/env.js';

// Buyer protection fee on the item price (not on shipping)
export function buyerFeeFor(itemOre) {
  return Math.round((itemOre * env.fees.buyerPercent) / 100) + env.fees.buyerFixedOre;
}

/**
 * All amounts in øre (integers).
 * Buyer pays: item + shipping + buyer protection.
 * Seller gets: item + shipping − seller fee.
 * Qup Market keeps: buyer protection + seller fee (and pays Stripe's fees from it).
 */
export function calcAmounts({ itemOre, shippingOre = 0 }) {
  const buyerFeeOre = buyerFeeFor(itemOre);
  const sellerFeeOre = Math.round((itemOre * env.fees.sellerPercent) / 100);
  return {
    itemOre,
    shippingOre,
    buyerFeeOre,
    sellerFeeOre,
    totalOre: itemOre + shippingOre + buyerFeeOre,
    platformFeeOre: buyerFeeOre + sellerFeeOre,
    sellerPayoutOre: itemOre + shippingOre - sellerFeeOre,
    currency: 'nok',
  };
}

export function formatNok(ore) {
  return new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK' }).format(ore / 100);
}
