'use client';

import { useEffect } from 'react';
import {
  IconArCamera,
  IconClose,
  IconMoveSlow,
  IconPhoneTable,
  IconShieldLock,
  IconTapPlace,
} from '@/components/Icons';
import type { ArCapabilityReport } from '@/types/ar';

interface ArPrePermissionSheetProps {
  open: boolean;
  productName: string;
  capabilities: ArCapabilityReport;
  onClose: () => void;
  onConfirmLaunch: () => void;
}

const STEPS = [
  {
    number: '1',
    title: 'Point at table',
    detail: 'Aim your phone toward a well-lit flat surface.',
    Icon: IconPhoneTable,
  },
  {
    number: '2',
    title: 'Move phone slowly',
    detail: 'Sweep left and right to detect the tabletop.',
    Icon: IconMoveSlow,
  },
  {
    number: '3',
    title: 'Tap to place',
    detail: 'Inspect at real 1:1 physical table scale.',
    Icon: IconTapPlace,
  },
] as const;

export function ArPrePermissionSheet({
  open,
  productName,
  capabilities,
  onClose,
  onConfirmLaunch,
}: ArPrePermissionSheetProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ar-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-[2rem] border border-white/15 bg-[#151515] p-6 pb-8 shadow-[0_-16px_48px_rgba(0,0,0,0.65)] sm:rounded-[2rem]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-white/20 sm:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#F5B942]">
              Ready for AR
            </p>
            <h2 id="ar-sheet-title" className="mt-1 text-xl font-semibold text-white">
              Place {productName} on your table
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AR instructions"
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#202020] text-white transition-colors hover:border-[#F5B942] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
          >
            <IconClose className="h-5 w-5" />
          </button>
        </div>

        <ol className="mt-6 grid gap-3">
          {STEPS.map(({ number, title, detail, Icon }) => (
            <li
              key={number}
              className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#202020] p-3.5"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#F5B942]/40 bg-[#151515] text-[#F5B942]">
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  {number}. {title}
                </p>
                <p className="text-xs text-white/65">{detail}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0A0A0A] px-4 py-3 text-xs text-white/80">
          <IconShieldLock className="h-4 w-4 shrink-0 text-[#F5B942]" />
          <span>Camera stays on your device. Nothing is recorded.</span>
        </div>

        {capabilities.exitsBrowserWhenLaunching && (
          <p className="mt-3 text-xs leading-relaxed text-white/60">
            {capabilities.preferredMode === 'quick-look'
              ? 'Apple AR Quick Look will open in the native iOS viewer outside this browser tab.'
              : 'Google Scene Viewer may open outside Chrome in the native Android AR viewer (requires ARCore).'}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onConfirmLaunch}
            className="inline-flex h-14 flex-1 items-center justify-center gap-2.5 rounded-full bg-[#F5B942] px-6 text-sm font-semibold text-[#0A0A0A] transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <IconArCamera className="h-5 w-5" />
            <span>Launch AR Camera</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-14 items-center justify-center rounded-full border border-white/15 bg-[#202020] px-6 text-sm font-medium text-white transition-colors hover:border-white/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
