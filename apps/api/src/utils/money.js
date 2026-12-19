// apps/api/src/utils/money.js
import { env } from '../config/env.js';

// All amounts in øre (integers). Platform fee is taken from the item price only.
export function calcAmounts({ itemOre, shippingOre = 0 }) {
  const platformFeeOre = Math.round((itemOre * env.orders.platformFeePercent) / 100);
  const totalOre = itemOre + shippingOre;
  return {
    itemOre,
    shippingOre,
    totalOre,
    platformFeeOre,
    sellerPayoutOre: totalOre - platformFeeOre,
    currency: 'nok',
  };
}

export function formatNok(ore) {
  return new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK' }).format(ore / 100);
}
