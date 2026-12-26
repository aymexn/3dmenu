import Link from 'next/link';
import { IconArrowLeft, IconCube } from '@/components/Icons';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#0A0A0A] px-6 text-center text-white">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-[#151515] text-[#F5B942]">
        <IconCube className="h-7 w-7" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold">Item not found</h1>
      <p className="mt-2 max-w-sm text-sm text-white/65">
        This product is not listed in the Black &amp; White Burger AR menu yet.
      </p>
      <Link
        href="/menu"
        className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-[#F5B942] px-6 text-sm font-semibold text-[#0A0A0A]"
      >
        <IconArrowLeft className="h-4 w-4" />
        <span>Back to Menu</span>
      </Link>
    </main>
  );
}
