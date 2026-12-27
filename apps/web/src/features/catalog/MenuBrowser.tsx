'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { IconArrowRight, IconCube } from '@/components/Icons';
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

  // Only show filter tabs when more than 1 category actually has 3D items (no empty dead clicks)
  const populatedCategoryCount = categories.filter(
    (cat) => cat.id !== 'all' && (counts[cat.id] ?? 0) > 0,
  ).length;

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'all') {
      return products;
    }
    return products.filter((product) => product.category === activeCategory);
  }, [activeCategory, products]);

  return (
    <div className="space-y-6">
      {populatedCategoryCount > 1 && (
        <CategoryFilter
          categories={categories}
          activeCategory={activeCategory}
          counts={counts}
          onSelect={setActiveCategory}
        />
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        {filteredProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}

        {/* Honest showcase link back to the Black Brisket entry scroll story (not a GLB yet) */}
        <Link
          href="/"
          className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-[#F6EEDC]/[0.12] bg-[#171513] transition-all duration-300 hover:border-[#D9A441]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9A441]"
        >
          <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#110E09] sm:aspect-[4/5]">
            <img
              src="/media/brisket/hero-burger.webp"
              alt="Black Brisket burger with golden brioche crown, pulled beef brisket, caramelised onions, Wyke peppered cheddar, iceberg lettuce and black charcoal bottom bun"
              className="h-[82%] w-[82%] object-contain transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <div className="absolute left-3.5 top-3.5 z-10">
              <span className="liquid-glass liquid-glass-dark inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D9A441]">
                <IconCube className="h-3.5 w-3.5" />
                <span>Scroll Story</span>
              </span>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-4 p-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D9A441]">
                Signature Burger
              </p>
              <h2 className="mt-1 font-serif text-2xl uppercase tracking-[0.02em] text-[#F6EEDC]">
                Black Brisket
              </h2>
              <p className="mt-2 font-serif text-sm leading-relaxed text-[#EDE3D1]/72">
                Golden brioche top, pulled beef brisket, caramelised onions, Wyke peppered cheddar, iceberg lettuce, flavoured mayo, and black charcoal bottom bun.
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#F6EEDC]/[0.08] pt-3.5">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D9A441]">
                From €14.90*
              </span>
              <span className="inline-flex h-12 items-center gap-2 rounded-full border border-[#D9A441]/60 px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#D9A441] transition-colors group-hover:bg-[#D9A441] group-hover:text-[#17130F]">
                <span>Explore</span>
                <IconArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
