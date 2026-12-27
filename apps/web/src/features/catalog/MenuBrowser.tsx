'use client';

import { useMemo, useState } from 'react';
import { IconCube } from '@/components/Icons';
import { CategoryFilter } from './CategoryFilter';
import { ProductCard } from './ProductCard';
import type { ProductCategory, ProductCategoryId, ResolvedProduct } from '@/types/catalog';

interface MenuBrowserProps {
  products: ResolvedProduct[];
  categories: readonly ProductCategory[];
}

export function MenuBrowser({ products, categories }: MenuBrowserProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategoryId>('all');

  const counts = useMemo(() => {
    const map: Record<ProductCategoryId, number> = {
      all: products.length,
      burgers: 0,
      drinks: 0,
      sides: 0,
      desserts: 0,
    };
    for (const product of products) {
      map[product.category] = (map[product.category] ?? 0) + 1;
    }
    return map;
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'all') {
      return products;
    }
    return products.filter((product) => product.category === activeCategory);
  }, [activeCategory, products]);

  return (
    <div className="space-y-5 sm:space-y-8">
      <CategoryFilter
        categories={categories}
        activeCategory={activeCategory}
        counts={counts}
        onSelect={setActiveCategory}
      />

      {filteredProducts.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-[2rem] border border-dashed border-white/15 bg-[#151515] px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#F5B942]/40 bg-[#202020] text-[#F5B942]">
            <IconCube className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-white">
            No 3D items in this category yet
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-white/60">
            New Black &amp; White Burger items can be added directly to the static catalog once their 3D assets are ready.
          </p>
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className="mt-6 inline-flex h-12 items-center justify-center rounded-full border border-[#F5B942]/60 bg-[#202020] px-6 text-sm font-medium text-[#F5B942] transition-colors hover:bg-[#F5B942] hover:text-[#0A0A0A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
          >
            Show all items
          </button>
        </div>
      )}
    </div>
  );
}
