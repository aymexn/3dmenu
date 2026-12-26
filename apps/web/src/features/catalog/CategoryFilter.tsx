'use client';

import {
  IconBurger,
  IconDessert,
  IconDrink,
  IconGrid,
  IconSides,
} from '@/components/Icons';
import type { ProductCategory, ProductCategoryId } from '@/types/catalog';

interface CategoryFilterProps {
  categories: readonly ProductCategory[];
  activeCategory: ProductCategoryId;
  counts: Record<ProductCategoryId, number>;
  onSelect: (category: ProductCategoryId) => void;
}

function renderCategoryIcon(icon: ProductCategory['icon']) {
  switch (icon) {
    case 'burger':
      return <IconBurger className="h-4 w-4" />;
    case 'drink':
      return <IconDrink className="h-4 w-4" />;
    case 'sides':
      return <IconSides className="h-4 w-4" />;
    case 'dessert':
      return <IconDessert className="h-4 w-4" />;
    case 'grid':
    default:
      return <IconGrid className="h-4 w-4" />;
  }
}

export function CategoryFilter({
  categories,
  activeCategory,
  counts,
  onSelect,
}: CategoryFilterProps) {
  return (
    <nav aria-label="Menu categories" className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="flex w-max items-center gap-2 pb-1 sm:w-auto sm:flex-wrap">
        {categories.map((category) => {
          const isActive = category.id === activeCategory;
          const count = counts[category.id] ?? 0;
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(category.id)}
              className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942] ${
                isActive
                  ? 'bg-gradient-to-r from-[#FFD066] via-[#F5B942] to-[#E87A2E] text-[#050507] shadow-[0_6px_24px_rgba(245,185,66,0.3)]'
                  : 'liquid-glass liquid-glass-dark text-white/85 hover:scale-[1.02] hover:text-white'
              }`}
            >
              {renderCategoryIcon(category.icon)}
              <span>{category.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                  isActive
                    ? 'bg-[#0A0A0A]/15 text-[#0A0A0A]'
                    : 'bg-white/10 text-white/60'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
