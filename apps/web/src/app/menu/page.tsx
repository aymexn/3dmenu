import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { getResolvedCatalog } from '@/data/asset-manifest';
import { BRAND, CATEGORIES } from '@/data/catalog';
import { MenuBrowser } from '@/features/catalog/MenuBrowser';

export const metadata: Metadata = {
  title: 'AR Menu',
  description: `Browse ${BRAND.name} ${BRAND.city} products ready for 1:1 tabletop AR preview.`,
};

export default function MenuPage() {
  const products = getResolvedCatalog();
  const formattedCount = String(products.length).padStart(2, '0');

  return (
    <div className="min-h-dvh bg-[#050507] text-[#FAF9F6]">
      <SiteHeader backHref="/" backLabel="Welcome" />

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-14">
        <div className="mb-6 flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-5 sm:mb-10 sm:flex-row sm:items-end sm:gap-4 sm:pb-8">
          <div className="max-w-xl">
            <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#F5B942] sm:text-[11px]">
              [ 01 ] {BRAND.fullTitle}
            </p>
            <h1 className="mt-2 text-[clamp(1.9rem,5vw,3.4rem)] font-medium leading-[1.02] tracking-[-0.035em] text-white">
              <em className="font-serif text-[1.08em] font-normal italic text-[#F5B942]">
                Tabletop
              </em>{' '}
              AR Menu
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/60">
              Select a product to inspect it in 3D or place it on your table at true 1:1 scale.
            </p>
          </div>
          <p className="shrink-0 text-[10px] font-medium uppercase tabular-nums tracking-[0.24em] text-white/45 sm:text-[11px]">
            {formattedCount} {products.length === 1 ? 'Item' : 'Items'} Configured
          </p>
        </div>

        <MenuBrowser products={products} categories={CATEGORIES} />
      </main>
    </div>
  );
}
