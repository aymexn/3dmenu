'use client';

import { IconAlert, IconExternalLink } from '@/components/Icons';
import { getExternalBrowserInstructions } from '@/lib/device-detection';
import type { InAppBrowserInfo } from '@/types/ar';

interface BrowserCompatibilityBannerProps {
  inAppBrowser: InAppBrowserInfo;
}

export function BrowserCompatibilityBanner({
  inAppBrowser,
}: BrowserCompatibilityBannerProps) {
  if (!inAppBrowser.isInApp) {
    return null;
  }

  return (
    <aside
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-[#F5B942]/45 bg-[#1A1610] p-4 text-white shadow-[0_12px_32px_rgba(0,0,0,0.4)]"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F5B942]/40 bg-[#262015] text-[#F5B942]">
          <IconAlert className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">
            Open in Chrome or Safari for the best AR experience.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-white/75">
            {inAppBrowser.appLabel
              ? `Detected ${inAppBrowser.appLabel}. `
              : ''}
            {getExternalBrowserInstructions(inAppBrowser)} You can keep browsing and previewing in 3D here.
          </p>
          <div className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B942]">
            <IconExternalLink className="h-3.5 w-3.5" />
            <span>Recommended: {inAppBrowser.recommendedBrowser}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
