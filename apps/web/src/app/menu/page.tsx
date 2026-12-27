import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { IconArrowRight } from '@/components/Icons';
import { getResolvedCatalog } from '@/data/asset-manifest';
import { BRAND, CATEGORIES } from '@/data/catalog';
import { MenuBrowser } from '@/features/catalog/MenuBrowser';

export const metadata: Metadata = {
  title: '3D & AR Menu',
  description: `Explore ${BRAND.name} ${BRAND.city} in 3D & 1:1 tabletop AR.`,
};

export default function MenuPage() {
  const products = getResolvedCatalog();

  return (
    <div className="min-h-dvh bg-[#110E09] text-[#F6EEDC]">
      <SiteHeader backHref="/" backLabel="Black Brisket" />

      <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#F6EEDC]/[0.08] pb-6 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D9A441]">
              {BRAND.fullTitle}
            </p>
            <h1 className="mt-2 font-serif text-[clamp(2.1rem,5vw,3.4rem)] font-normal uppercase leading-[1.04] text-[#F6EEDC]">
              Menu 3D
            </h1>
            <p className="mt-2 font-serif text-base text-[#EDE3D1]/72">
              Tap Pepsi to inspect the real 3D can and launch tabletop AR, or revisit the Black Brisket story.
            </p>
          </div>
          <Link
            href="/item/pepsi"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#D9A441] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#17130F] transition-colors hover:bg-[#E8B95B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9A441]"
          >
            <span>Open Pepsi 3D</span>
            <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <MenuBrowser products={products} categories={CATEGORIES} />
      </main>
    </div>
  );
}
