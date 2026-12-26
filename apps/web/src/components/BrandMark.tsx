import { BRAND } from '@/data/catalog';

interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="liquid-glass liquid-glass-dark flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tracking-[0.12em] text-white"
        aria-hidden="true"
      >
        <span>B</span>
        <span className="text-[#F5B942]">&amp;</span>
        <span>W</span>
      </div>
      {!compact && (
        <div className="leading-tight">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white">
            {BRAND.name}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.24em] text-white/65">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F5B942]" aria-hidden="true" />
            <span>{BRAND.city} · AR</span>
          </p>
        </div>
      )}
    </div>
  );
}
