'use client';

import { useState } from 'react';
import { IconCube } from '@/components/Icons';

interface ProductThumbnailProps {
  src: string;
  alt: string;
  productName: string;
  fit?: 'cover' | 'contain';
}

export function ProductThumbnail({
  src,
  alt,
  productName,
  fit = 'cover',
}: ProductThumbnailProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex h-full w-full flex-col items-center justify-center bg-[#151515] text-center"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F5B942]/40 bg-[#202020] text-[#F5B942]">
          <IconCube className="h-7 w-7" />
        </div>
        <span className="mt-3 text-xs uppercase tracking-[0.2em] text-white/55">
          {productName}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`h-full w-full transition-transform duration-500 group-hover:scale-[1.04] ${
        fit === 'contain' ? 'object-contain' : 'object-cover'
      }`}
    />
  );
}
