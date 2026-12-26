'use client';

import Link from 'next/link';
import { IconAlert, IconReset } from '@/components/Icons';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#0A0A0A] px-6 text-center text-white">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#F5B942]/40 bg-[#151515] text-[#F5B942]">
        <IconAlert className="h-7 w-7" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-white/65">
        The experience encountered an unexpected error. Try reloading the view or return to the menu.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-[#F5B942] px-6 text-sm font-semibold text-[#0A0A0A]"
        >
          <IconReset className="h-4 w-4" />
          <span>Try again</span>
        </button>
        <Link
          href="/menu"
          className="inline-flex h-12 items-center rounded-full border border-white/20 bg-[#151515] px-6 text-sm font-medium text-white"
        >
          Back to Menu
        </Link>
      </div>
    </main>
  );
}
