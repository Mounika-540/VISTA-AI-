import productsRaw from './products.json';
import { Category, Product } from '../types';

export const HERO_SHOWCASE_IMAGE = '/src/assets/images/hero_vista_showcase_1797917942170.jpg';

export const PRODUCTS: Product[] = productsRaw as Product[];

export const CATEGORIES: Category[] = [
  'All',
  'Audio',
  'Wearables',
  'Footwear',
  'Home & Lighting',
  'Photography',
  'Desk & Carry',
];

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function getComplementaryProducts(product: Product, limit = 3): Product[] {
  const explicit = product.complementaryIds
    .map((id) => getProductById(id))
    .filter((p): p is Product => Boolean(p));

  if (explicit.length >= limit) {
    return explicit.slice(0, limit);
  }

  const remaining = PRODUCTS.filter(
    (p) => p.id !== product.id && !explicit.some((e) => e.id === p.id) && p.category !== product.category
  ).sort((a, b) => b.rating - a.rating);

  return [...explicit, ...remaining].slice(0, limit);
}

export function getComplementaryForList(productIds: string[], limit = 4): Product[] {
  const excluded = new Set(productIds);
  const scores = new Map<string, number>();

  productIds.forEach((id) => {
    const item = getProductById(id);
    if (!item) return;
    item.complementaryIds.forEach((cid, idx) => {
      if (!excluded.has(cid)) {
        scores.set(cid, (scores.get(cid) ?? 0) + (3 - idx * 0.5));
      }
    });
  });

  const ranked = Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => getProductById(id))
    .filter((p): p is Product => Boolean(p));

  if (ranked.length >= limit) {
    return ranked.slice(0, limit);
  }

  const fallback = PRODUCTS.filter((p) => !excluded.has(p.id) && !ranked.some((r) => r.id === p.id)).sort(
    (a, b) => b.rating - a.rating
  );

  return [...ranked, ...fallback].slice(0, limit);
}
