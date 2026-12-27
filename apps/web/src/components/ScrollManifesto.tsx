'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface ManifestoToken {
  text: string;
  accent?: 'gold' | 'serif';
}

const TOKENS: readonly ManifestoToken[] = [
  { text: 'We' },
  { text: 'believe' },
  { text: 'a' },
  { text: 'menu' },
  { text: 'should' },
  { text: 'never' },
  { text: 'leave' },
  { text: 'you' },
  { text: 'guessing.', accent: 'serif' },
  { text: 'No' },
  { text: 'app.' },
  { text: 'No' },
  { text: 'account.' },
  { text: 'Just' },
  { text: 'point' },
  { text: 'your' },
  { text: 'camera' },
  { text: 'to' },
  { text: 'place' },
  { text: 'every' },
  { text: 'dish' },
  { text: 'at' },
  { text: 'true', accent: 'gold' },
  { text: '1:1', accent: 'gold' },
  { text: 'table', accent: 'gold' },
  { text: 'scale.', accent: 'serif' },
];

/**
 * Scroll-linked word-by-word opacity reveal inspired by strict monochrome
 * editorial layouts: words illuminate smoothly from muted charcoal to crisp
 * white / warm gold as the section travels through the viewport.
 */
export function ScrollManifesto() {
  const containerRef = useRef<HTMLParagraphElement | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) {
      return;
    }

    const spans = Array.from(el.querySelectorAll<HTMLSpanElement>('[data-word]'));
    const total = spans.length;

    if (reducedMotion) {
      for (const span of spans) {
        span.style.opacity = '1';
      }
      return;
    }

    let ticking = false;

    const update = () => {
      ticking = false;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.85;
      const end = vh * 0.22;
      const progress = Math.max(0, Math.min(1, (start - rect.top) / (start - end + rect.height)));

      for (let i = 0; i < total; i += 1) {
        const span = spans[i];
        if (!span) continue;
        const a = i / total - 0.1;
        const b = i / total + 0.06;
        const t = Math.max(0, Math.min(1, (progress - a) / (b - a)));
        span.style.opacity = (0.2 + 0.8 * t).toFixed(3);
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', update);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', update);
    };
  }, [reducedMotion]);

  return (
    <p
      ref={containerRef}
      className="mx-auto max-w-4xl text-balance text-center text-[clamp(1.75rem,4.6vw,3.5rem)] font-medium leading-[1.18] tracking-[-0.03em] text-white"
    >
      {TOKENS.map((token, idx) => (
        <span key={`${token.text}-${idx}`}>
          <span
            data-word
            style={{ opacity: reducedMotion ? 1 : 0.2 }}
            className={`inline-block transition-opacity duration-75 ${
              token.accent === 'gold'
                ? 'text-[#F5B942]'
                : token.accent === 'serif'
                  ? 'font-serif text-[1.08em] font-normal italic tracking-[-0.02em] text-[#FAF9F6]'
                  : 'text-[#FAF9F6]'
            }`}
          >
            {token.text}
          </span>
          {idx < TOKENS.length - 1 ? ' ' : ''}
        </span>
      ))}
    </p>
  );
}
