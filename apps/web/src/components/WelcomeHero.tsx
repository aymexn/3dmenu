'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BrandMark } from './BrandMark';
import {
  IconArCamera,
  IconArrowRight,
  IconMoveSlow,
  IconPhoneTable,
  IconTapPlace,
} from './Icons';
import { ScrollManifesto } from './ScrollManifesto';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { BRAND } from '@/data/catalog';

const AR_STEPS = [
  {
    index: '01',
    title: 'Point at table',
    detail: 'Aim your phone camera toward any well-lit flat surface.',
    Icon: IconPhoneTable,
  },
  {
    index: '02',
    title: 'Move slowly',
    detail: 'Let WebXR, Scene Viewer, or Quick Look lock onto the plane.',
    Icon: IconMoveSlow,
  },
  {
    index: '03',
    title: 'Inspect at 1:1',
    detail: 'Walk around the product at calibrated real-world dimensions.',
    Icon: IconTapPlace,
  },
] as const;

const DESKTOP_EMBERS = [
  { left: '58%', top: '72%', size: 4, dur: '7.5s', delay: '0s', cool: false },
  { left: '66%', top: '78%', size: 3, dur: '8.2s', delay: '1.3s', cool: false },
  { left: '74%', top: '74%', size: 5, dur: '6.8s', delay: '2.4s', cool: false },
  { left: '82%', top: '76%', size: 3, dur: '9.1s', delay: '0.7s', cool: true },
  { left: '62%', top: '68%', size: 3, dur: '7.0s', delay: '3.6s', cool: false },
  { left: '79%', top: '66%', size: 4, dur: '8.6s', delay: '4.1s', cool: false },
  { left: '71%', top: '82%', size: 4, dur: '7.9s', delay: '1.9s', cool: false },
] as const;

/**
 * High-contrast nocturnal culinary hero combining photorealistic studio food
 * imagery (desktop widescreen basalt smash burger + mobile looping Remotion
 * ember-spark video), molten-amber accents, subtle cobalt rim contrast, and
 * editorial typography.
 */
export function WelcomeHero() {
  const reducedMotion = useReducedMotion();
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  return (
    <div className="relative bg-[#050507] text-[#FAF9F6]">
      {/* Faint architectural side guide lines on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-1/2 z-20 hidden w-full max-w-6xl -translate-x-1/2 border-x border-white/[0.045] lg:block"
      />

      {/* VIEWPORT-LOCKED CINEMATIC HERO */}
      <section className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#050507]">
        {/* Ambient molten-amber + subtle electric-cobalt studio atmosphere */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 72% 48%, rgba(245,185,66,0.14) 0%, rgba(232,111,45,0.06) 32%, rgba(5,5,7,1) 70%), radial-gradient(circle at 86% 24%, rgba(47,124,246,0.08) 0%, transparent 45%)',
          }}
        />

        {/* MOBILE (< lg): Full-bleed looping 3D ember-spark smash burger video */}
        <div className={`pointer-events-none absolute inset-0 lg:hidden ${reducedMotion ? '' : 'in-zoom'}`}>
          {!posterFailed && (
            <img
              src="/media/hero-burger-mobile.webp"
              alt=""
              aria-hidden="true"
              onError={() => setPosterFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-[50%_38%]"
            />
          )}

          {!reducedMotion && !videoFailed && (
            <video
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              poster={posterFailed ? undefined : '/media/hero-burger-mobile.webp'}
              onLoadedData={() => setVideoReady(true)}
              onError={() => setVideoFailed(true)}
              aria-hidden="true"
              className={`absolute inset-0 h-full w-full object-cover object-[50%_38%] transition-opacity duration-500 ${
                videoReady ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <source src="/media/welcome-hero.mp4" type="video/mp4" />
            </video>
          )}
        </div>

        {/* DESKTOP (lg+): Widescreen volcanic-basalt smash burger seamlessly fading left */}
        <div className={`pointer-events-none absolute inset-0 hidden lg:block ${reducedMotion ? '' : 'in-zoom'}`}>
          <img
            src="/media/hero-burger-desktop.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-[76%_50%]"
          />

          {/* Floating molten-amber embers rising gently through the steam */}
          {!reducedMotion &&
            DESKTOP_EMBERS.map((ember, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className="animate-ember-float absolute rounded-full"
                style={{
                  left: ember.left,
                  top: ember.top,
                  width: `${ember.size}px`,
                  height: `${ember.size}px`,
                  backgroundColor: ember.cool ? '#6FB2FF' : '#FFCA5C',
                  boxShadow: ember.cool
                    ? '0 0 12px rgba(47,124,246,0.9)'
                    : '0 0 14px rgba(245,185,66,0.95), 0 0 28px rgba(232,111,45,0.6)',
                  ['--ember-dur' as string]: ember.dur,
                  ['--ember-delay' as string]: ember.delay,
                }}
              />
            ))}
        </div>

        {/* Directional legibility scrims */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 lg:hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(5,5,7,0.82) 0%, rgba(5,5,7,0.06) 24%, rgba(5,5,7,0.04) 50%, rgba(5,5,7,0.78) 73%, rgba(5,5,7,0.98) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden lg:block"
          style={{
            background:
              'linear-gradient(90deg, rgba(5,5,7,0.96) 0%, rgba(5,5,7,0.88) 38%, rgba(5,5,7,0.18) 64%, rgba(5,5,7,0.22) 100%), linear-gradient(180deg, rgba(5,5,7,0.55) 0%, rgba(5,5,7,0) 20%, rgba(5,5,7,0) 78%, rgba(5,5,7,0.95) 100%)',
          }}
        />

        {/* Floating liquid-glass header bar */}
        <header className="in-down relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 pt-6 sm:px-8">
          <BrandMark />

          <nav aria-label="Primary navigation" className="flex items-center gap-2.5">
            <Link
              href="/menu"
              className="liquid-glass liquid-glass-dark hidden h-11 items-center rounded-full px-5 text-xs font-medium uppercase tracking-[0.2em] text-white/85 transition-transform hover:scale-[1.03] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942] sm:inline-flex"
            >
              Menu
            </Link>
            <span className="liquid-glass liquid-glass-dark inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[10px] font-medium uppercase tracking-[0.22em] text-white/85 sm:text-[11px]">
              {BRAND.city}, BE
            </span>
          </nav>
        </header>

        {/* Bottom-anchored editorial hero composition */}
        <div className="relative z-20 mx-auto grid w-full max-w-6xl gap-8 px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-12 sm:px-8 sm:pb-14 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-2xl">
            <div
              style={{ ['--d' as string]: '120ms' }}
              className="in-fade liquid-glass liquid-glass-dark inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.24em] text-[#F5B942] sm:text-[11px]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#E86F2D] shadow-[0_0_8px_#E86F2D]" aria-hidden="true" />
              <span>Tabletop Augmented Reality</span>
            </div>

            <h1 className="mt-4 text-[clamp(2.5rem,5.2vw,4.6rem)] font-medium leading-[0.98] tracking-[-0.04em] text-[#FAF9F6] [text-shadow:0_14px_38px_rgba(0,0,0,0.62)]">
              <span style={{ ['--d' as string]: '200ms' }} className="in-blur block lg:whitespace-nowrap">
                See it{' '}
                <em className="font-serif text-[1.09em] font-normal italic tracking-[-0.025em] text-[#F5B942]">
                  on your table
                </em>
              </span>
              <span style={{ ['--d' as string]: '340ms' }} className="in-blur block lg:whitespace-nowrap">
                before you choose.
              </span>
            </h1>

            <p
              style={{ ['--d' as string]: '480ms' }}
              className="in-fade mt-4 max-w-md text-[15px] leading-relaxed text-white/75 sm:text-base"
            >
              No app download. No account. Point your phone camera at the table to inspect Black &amp; White Burger items at exact physical scale.
            </p>

            <div
              style={{ ['--d' as string]: '620ms' }}
              className="in-fade mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
            >
              <Link
                href="/menu"
                className="btn-roll cta-amber inline-flex h-14 w-full items-center justify-between gap-4 rounded-full pl-7 pr-2.5 text-sm font-semibold sm:w-auto sm:justify-center"
              >
                <span className="btn-roll__window">
                  <span className="btn-roll__track">
                    <span>Explore in AR</span>
                    <span aria-hidden="true">Explore in AR</span>
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="btn-roll__chip flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#050507] text-[#F5B942]"
                >
                  <IconArrowRight className="h-4 w-4" />
                </span>
              </Link>

              <Link
                href="/item/pepsi"
                className="liquid-glass liquid-glass-dark inline-flex h-14 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-medium text-white transition-transform hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942] sm:w-auto"
              >
                <IconArCamera className="h-4 w-4 text-[#2F7CF6]" />
                <span>Quick Preview</span>
              </Link>
            </div>
          </div>

          {/* Quiet right-corner editorial index (desktop) */}
          <div
            style={{ ['--d' as string]: '720ms' }}
            className="in-fade hidden flex-col items-end gap-2 text-right lg:flex"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-white/50">
              01 / 03
            </p>
            <p className="text-xs uppercase tracking-[0.22em] text-white/75">
              1:1 Calibrated Scale
            </p>
            <a
              href="#manifesto"
              className="mt-1 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#F5B942] transition-opacity hover:opacity-80"
            >
              <span>Scroll to discover</span>
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </section>

      {/* EDITORIAL METADATA BAR */}
      <div className="relative z-10 border-y border-white/[0.08] bg-[#050507]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-[10px] font-medium uppercase tracking-[0.26em] text-white/55 sm:px-8 sm:text-[11px]">
          <span>
            {BRAND.city} · <span className="text-white/90">{BRAND.country}</span>
          </span>
          <span className="hidden text-[#F5B942] sm:inline">Scroll to discover</span>
          <span>Zero-Install WebAR</span>
        </div>
      </div>

      {/* SCROLL-LINKED MANIFESTO SECTION */}
      <section
        id="manifesto"
        className="relative z-10 mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-36"
      >
        <p className="mb-8 text-center text-[10px] font-medium uppercase tracking-[0.28em] text-[#F5B942] sm:text-[11px]">
          [ 01 ] The Experience
        </p>
        <ScrollManifesto />
        <p className="mx-auto mt-10 max-w-md text-center text-sm leading-relaxed text-white/55">
          Independent of ordering and POS systems. Built strictly for instant mobile visualization in Chrome and Safari.
        </p>
      </section>

      {/* EDITORIAL 3-STEP AR GUIDE */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-24 sm:px-8 sm:pb-32">
        <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.1] bg-[#0B0B0F] p-6 sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-25 blur-3xl"
            style={{
              background: 'radial-gradient(circle, #F5B942 0%, #E86F2D 45%, transparent 72%)',
            }}
          />

          <div className="relative flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#F5B942] sm:text-[11px]">
                [ 02 ] How It Works
              </p>
              <h2 className="mt-2.5 text-3xl font-medium tracking-[-0.03em] text-white sm:text-4xl">
                Three steps from{' '}
                <em className="font-serif text-[1.08em] font-normal italic text-[#F5B942]">
                  scan to table.
                </em>
              </h2>
            </div>

            <Link
              href="/menu"
              className="liquid-glass liquid-glass-dark inline-flex h-12 shrink-0 items-center justify-center gap-2 self-start rounded-full px-5 text-xs font-medium uppercase tracking-[0.2em] text-white transition-transform hover:scale-[1.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942] sm:self-auto"
            >
              <span>Open AR Menu</span>
              <IconArrowRight className="h-3.5 w-3.5 text-[#F5B942]" />
            </Link>
          </div>

          <ol className="relative mt-8 grid gap-4 md:grid-cols-3">
            {AR_STEPS.map(({ index, title, detail, Icon }) => (
              <li
                key={index}
                className="group flex flex-col justify-between rounded-[1.5rem] border border-white/[0.08] bg-[#121218] p-6 transition-colors hover:border-[#F5B942]/45"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="liquid-glass flex h-12 w-12 items-center justify-center rounded-2xl text-[#F5B942]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-medium tabular-nums tracking-[0.22em] text-white/40">
                    {index}
                  </span>
                </div>
                <div className="mt-10">
                  <h3 className="text-lg font-medium tracking-tight text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/60">{detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* MINIMAL FOOTER */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#050507]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-center text-[11px] uppercase tracking-[0.22em] text-white/45 sm:flex-row sm:px-8 sm:text-left">
          <span>{BRAND.fullTitle}</span>
          <span>Camera stays on your device · Nothing is recorded</span>
        </div>
      </footer>
    </div>
  );
}
