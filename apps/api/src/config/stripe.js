// apps/api/src/config/stripe.js
import Stripe from 'stripe';
import { env } from './env.js';

export const stripe = new Stripe(env.stripeSecretKey);
