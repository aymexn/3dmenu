import { IconRuler } from '@/components/Icons';
import {
  formatDimensionsCm,
  formatDimensionsMeters,
  getScaleStatusLabel,
} from '@/lib/assets';
import type { DimensionsMeters, ScaleValidationStatus } from '@/types/asset';

interface DimensionBadgeProps {
  dimensions: DimensionsMeters;
  scaleStatus: ScaleValidationStatus;
}

export function DimensionBadge({ dimensions, scaleStatus }: DimensionBadgeProps) {
  return (
    <section
      aria-label="Physical dimensions"
      className="rounded-[1.75rem] border border-white/[0.1] bg-[#111113] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-white/60">
          <IconRuler className="h-4 w-4 text-[#F5B942]" />
          <span>Real-World Scale (1:1)</span>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            scaleStatus === 'ok'
              ? 'border-[#F5B942]/50 bg-[#F5B942]/15 text-[#F5B942]'
              : scaleStatus === 'mismatch'
                ? 'border-red-400/50 bg-red-500/15 text-red-200'
                : 'border-white/15 bg-[#202020] text-white/70'
          }`}
        >
          {getScaleStatusLabel(scaleStatus)}
        </span>
      </div>

      <p className="mt-3 text-lg font-semibold tabular-nums text-white">
        {formatDimensionsCm(dimensions)}
      </p>
      <p className="mt-1 text-xs tabular-nums text-white/55">
        {formatDimensionsMeters(dimensions)} (W × H × D)
      </p>
    </section>
  );
}
