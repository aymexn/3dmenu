import Link from 'next/link';
import { IconArrowRight, IconCube, IconRuler } from '@/components/Icons';
import { ProductThumbnail } from '@/features/products/ProductThumbnail';
import { formatDimensionsCm, getAssetStatusLabel } from '@/lib/assets';
import type { ResolvedProduct } from '@/types/catalog';

interface ProductCardProps {
  product: ResolvedProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const statusLabel = getAssetStatusLabel(product.asset.status);

  return (
    <Link
      href={`/item/${product.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-[#F6EEDC]/[0.12] bg-[#171513] transition-all duration-300 hover:border-[#D9A441]/60 hover:bg-[#1E1A16] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9A441]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0D0B08] sm:aspect-[4/5]">
        <ProductThumbnail
          src={product.posterPath}
          alt={product.posterAlt}
          productName={product.name}
          fit="contain"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#171513] to-transparent" aria-hidden="true" />

        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-2">
          <span
            className={`liquid-glass liquid-glass-dark inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${
              product.isAssetReady ? 'text-[#D9A441]' : 'text-[#F6EEDC]/85'
            }`}
          >
            <IconCube className="h-3.5 w-3.5 text-[#D9A441]" />
            <span>{statusLabel}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D9A441]">
                {product.category}
              </p>
              <h2 className="mt-1 font-serif text-2xl uppercase tracking-[0.02em] text-[#F6EEDC]">
                {product.name}
              </h2>
            </div>
            {product.volumeOrWeight && (
              <span className="liquid-glass liquid-glass-dark rounded-full px-3 py-1 text-[11px] font-medium text-[#F6EEDC]/85">
                {product.volumeOrWeight}
              </span>
            )}
          </div>
          <p className="mt-2 font-serif text-sm text-[#EDE3D1]/72">{product.shortLabel}</p>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#F6EEDC]/[0.08] pt-3.5">
          <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-[#EDE3D1]/65">
            <IconRuler className="h-3.5 w-3.5 text-[#D9A441]" />
            <span>{formatDimensionsCm(product.dimensions)}</span>
          </span>
          <span className="inline-flex h-12 items-center gap-2 rounded-full bg-[#D9A441] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#17130F] transition-colors group-hover:bg-[#E8B95B]">
            <span>Open 3D</span>
            <IconArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
