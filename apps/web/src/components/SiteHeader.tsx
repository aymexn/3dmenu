import Link from 'next/link';
import { BrandMark } from './BrandMark';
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
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#050507]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {backHref ? (
            <Link
              href={backHref}
              aria-label={backLabel}
              className="liquid-glass liquid-glass-dark inline-flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-3.5 text-sm font-medium text-white transition-transform hover:scale-[1.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
            >
              <IconArrowLeft className="h-4 w-4" />
              <span className="hidden text-xs uppercase tracking-[0.16em] sm:inline">{backLabel}</span>
            </Link>
          ) : (
            <Link
              href="/"
              className="inline-flex min-h-12 items-center rounded-full pr-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
              aria-label="Black & White Burger Mons Home"
            >
              <BrandMark />
            </Link>
          )}
        </div>

        {backHref && (
          <Link
            href="/"
            className="inline-flex min-h-12 items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
            aria-label="Black & White Burger Mons Home"
          >
            <BrandMark compact />
          </Link>
        )}

        <div className="flex items-center gap-2">
          {showMenuLink ? (
            <Link
              href="/menu"
              className="liquid-glass liquid-glass-dark inline-flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium text-white transition-transform hover:scale-[1.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
            >
              <IconGrid className="h-4 w-4 text-[#F5B942]" />
              <span className="hidden text-xs uppercase tracking-[0.16em] sm:inline">Menu</span>
            </Link>
          ) : (
            <div className="w-12" aria-hidden="true" />
          )}
        </div>
      </div>
    </header>
  );
}
