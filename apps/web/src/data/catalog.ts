import type { ProductCatalogItem, ProductCategory } from '@/types/catalog';

export const BRAND = {
  name: 'Black & White Burger',
  shortName: 'B&W Burger',
  city: 'Mons',
  country: 'Belgium',
  fullTitle: 'Black & White Burger • Mons',
  tagline: 'Zero-install tabletop AR experience',
} as const;

export const CATEGORIES: readonly ProductCategory[] = [
  { id: 'all', label: 'All', icon: 'grid' },
  { id: 'drinks', label: 'Drinks', icon: 'drink' },
  { id: 'burgers', label: 'Burgers', icon: 'burger' },
  { id: 'sides', label: 'Sides', icon: 'sides' },
  { id: 'desserts', label: 'Desserts', icon: 'dessert' },
] as const;

/**
 * Single static catalog source of truth.
 * No backend, database, or runtime API is required.
 */
export const CATALOG: readonly ProductCatalogItem[] = [
  {
    id: 'pepsi-can',
    slug: 'pepsi',
    modelKey: 'pepsi',
    name: 'Pepsi',
    shortLabel: 'Chilled 330 ml Sleek Can',
    category: 'drinks',
    description: 'Chilled classic Pepsi served in a 330 ml sleek aluminum can, scaled to true 1:1 tabletop AR dimensions.',
    volumeOrWeight: '330 ml',
    dimensions: {
      width: 0.06,
      height: 0.146,
      depth: 0.059,
    },
    posterPath: '/media/pepsi-poster.webp',
    posterAlt: 'Studio product render of a chilled 330 ml cobalt-silver can with condensation droplets',
    modelPaths: {
      glb: '/models/pepsi.glb',
      usdz: '/models/pepsi.usdz',
    },
    accentTone: 'silver',
  },
] as const;

export function getAllProducts(): readonly ProductCatalogItem[] {
  return CATALOG;
}

export function getProductBySlug(slug: string): ProductCatalogItem | undefined {
  return CATALOG.find((product) => product.slug === slug);
}

export function getProductById(id: string): ProductCatalogItem | undefined {
  return CATALOG.find((product) => product.id === id);
}
