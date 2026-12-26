'use client';

import { useEffect, useState } from 'react';
import { IconQr } from '@/components/Icons';
import { generateValidatedQrCode } from '@/lib/qr';

interface DesktopQrCardProps {
  productName: string;
  slug: string;
}

export function DesktopQrCard({ productName, slug }: DesktopQrCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [targetUrl, setTargetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function buildQr() {
      try {
        const origin = window.location.origin;
        const rawUrl = `${origin}/item/${encodeURIComponent(slug)}`;
        const result = await generateValidatedQrCode(rawUrl);
        if (!active) {
          return;
        }
        setTargetUrl(result.validUrl);
        setQrDataUrl(result.dataUrl);
        setError(null);
      } catch {
        if (!active) {
          return;
        }
        setError('Could not generate a validated QR code for this URL.');
      }
    }

    void buildQr();

    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <section
      aria-label="Open on mobile for AR"
      className="rounded-[1.75rem] border border-white/[0.1] bg-[#111113] p-5"
    >
      <div className="flex items-start gap-4">
        <div className="shrink-0">
          {qrDataUrl ? (
            <div className="overflow-hidden rounded-2xl bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
              <img
                src={qrDataUrl}
                alt={`QR code to open ${productName} in AR on a mobile phone`}
                width={120}
                height={120}
                className="h-[120px] w-[120px]"
              />
            </div>
          ) : (
            <div className="flex h-[136px] w-[136px] items-center justify-center rounded-2xl border border-white/15 bg-[#202020] text-[#F5B942]">
              <IconQr className="h-10 w-10" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#F5B942]">
            Scan on Phone
          </p>
          <h2 className="mt-1 text-base font-semibold text-white">
            View {productName} on your table
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-white/65">
            AR tabletop placement is designed for compatible iPhone (Safari) and Android (Chrome) devices.
          </p>
          {error ? (
            <p className="mt-2 text-xs text-red-200">{error}</p>
          ) : (
            targetUrl && (
              <p className="mt-2 break-all text-[11px] text-white/45">{targetUrl}</p>
            )
          )}
        </div>
      </div>
    </section>
  );
}
