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
      className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-white/[0.1] bg-[#0D0D12] transition-all duration-300 hover:border-[#F5B942]/55 hover:bg-[#12121A] hover:shadow-[0_20px_50px_rgba(47,124,246,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#06070A] sm:aspect-[4/5]">
        <ProductThumbnail
          src={product.posterPath}
          alt={product.posterAlt}
          productName={product.name}
          fit="contain"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0D0D12] to-transparent" aria-hidden="true" />

        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-2">
          <span
            className={`liquid-glass liquid-glass-dark inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] ${
              product.isAssetReady ? 'text-[#F5B942]' : 'text-white/85'
            }`}
          >
            <IconCube className="h-3.5 w-3.5 text-[#2F7CF6]" />
            <span>{statusLabel}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#F5B942]">
                {product.category}
              </p>
              <h2 className="mt-1 text-2xl font-medium tracking-[-0.025em] text-white">
                {product.name}
              </h2>
            </div>
            {product.volumeOrWeight && (
              <span className="liquid-glass liquid-glass-dark rounded-full px-3 py-1 text-[11px] font-medium text-white/85">
                {product.volumeOrWeight}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-white/60">{product.shortLabel}</p>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
          <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-white/65">
            <IconRuler className="h-3.5 w-3.5 text-[#F5B942]" />
            <span>{formatDimensionsCm(product.dimensions)}</span>
          </span>
          <span className="inline-flex h-12 items-center gap-2 rounded-full bg-white/[0.07] pl-4 pr-2 text-xs font-medium text-white transition-all group-hover:bg-gradient-to-r group-hover:from-[#FFD066] group-hover:to-[#E87A2E] group-hover:text-[#050507]">
            <span>Preview</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.1] transition-transform duration-300 group-hover:rotate-[-45deg] group-hover:bg-[#050507] group-hover:text-[#F5B942]">
              <IconArrowRight className="h-3.5 w-3.5" />
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}
