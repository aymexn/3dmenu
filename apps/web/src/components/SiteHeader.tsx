import Link from 'next/link';
import { IconArrowLeft, IconGrid } from './Icons';

interface SiteHeaderProps {
  backHref?: string;
  backLabel?: string;
  showMenuLink?: boolean;
}

export function SiteHeader({
  backHref,
  backLabel = 'Back',
  showMenuLink = false,
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#F6EEDC]/[0.08] bg-[#110E09]/88 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {backHref ? (
            <Link
              href={backHref}
              aria-label={backLabel}
              className="liquid-glass liquid-glass-dark inline-flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-3.5 text-sm font-medium text-[#F6EEDC] transition-colors hover:text-[#E8B95B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9A441]"
            >
              <IconArrowLeft className="h-4 w-4" />
              <span className="hidden text-[11px] font-semibold uppercase tracking-[0.16em] sm:inline">
                {backLabel}
              </span>
            </Link>
          ) : (
            <Link
              href="/"
              className="inline-flex min-h-12 items-center gap-2.5 text-[#F6EEDC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9A441]"
              aria-label="Black & White Burger Home"
            >
              <BwSplitMark />
              <span className="text-xs font-semibold uppercase tracking-[0.16em]">
                B&amp;W Burger
              </span>
            </Link>
          )}
        </div>

        {backHref && (
          <Link
            href="/"
            className="inline-flex min-h-12 items-center gap-2 text-[#F6EEDC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9A441]"
            aria-label="Black Brisket Home"
          >
            <BwSplitMark />
            <span className="font-serif text-lg tracking-[0.06em] text-[#F6EEDC]">
              B&amp;W
            </span>
          </Link>
        )}

        <div className="flex items-center gap-2">
          {showMenuLink ? (
            <Link
              href="/menu"
              className="liquid-glass liquid-glass-dark inline-flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium text-[#F6EEDC] transition-colors hover:text-[#E8B95B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9A441]"
            >
              <IconGrid className="h-4 w-4 text-[#D9A441]" />
              <span className="hidden text-[11px] font-semibold uppercase tracking-[0.16em] sm:inline">
                Menu 3D
              </span>
            </Link>
          ) : (
            <div className="w-12" aria-hidden="true" />
          )}
        </div>
      </div>
    </header>
  );
}

function BwSplitMark() {
  return (
    <svg className="h-7 w-7 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18" stroke="#D9A441" strokeWidth="1.4" />
      <path d="M20 2a18 18 0 0 1 0 36Z" fill="#F6EEDC" />
      <path d="M20 2a18 18 0 0 0 0 36Z" fill="#171513" />
      <text x="12.5" y="24" textAnchor="middle" fill="#F6EEDC" fontSize="11" fontWeight="700">
        B
      </text>
      <text x="27.5" y="24" textAnchor="middle" fill="#110E09" fontSize="11" fontWeight="700">
        W
      </text>
    </svg>
  );
}
