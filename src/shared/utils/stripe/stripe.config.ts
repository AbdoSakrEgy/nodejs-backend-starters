import Stripe from 'stripe';
import { env } from '../../../config/env';

let client: InstanceType<typeof Stripe> | undefined;
export function getStripeClient() {
  if (!env.STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY is required for Stripe');
  return client ??= new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2026-04-22.dahlia' });
}
