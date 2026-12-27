'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

interface LayerSpec {
  key: string;
  src: string;
  ratio: number;
  visFrac: number;
  dropDelay: number;
  stackY: number;
  expY: number;
}

interface LayerMetric {
  cx: number;
  y: number;
  drawW: number;
  drawH: number;
  visW: number;
}

const CONFIG = {
  BG: '#110E09',
  INK: '#F6EEDC',
  ACCENT: '#D9A441',
  INTRO_DURATION_S: 4.1,
  // Exact measured geometry of /media/brisket/end-bg.webp (1344x756) & hero-burger.webp (botFrac: 0.8555)
  PLINTH: {
    centerXFrac: 0.496,
    topSurfaceYFrac: 0.674,
    burgerWidthOnPlinthFrac: 0.272,
    heroBotFrac: 0.8555,
  },
  HERO_SRC: '/media/brisket/hero-burger.webp',
  END_BG_SRC: '/media/brisket/end-bg.webp',
  // Exact measured proportions from gourmet_brisket_burger_exploded_view (unified 720px width)
  LAYERS: [
    { key: 'top-bun', src: '/media/brisket/layer-0-top-bun.webp', ratio: 0.2194, visFrac: 0.4896, dropDelay: 1.48, stackY: -98, expY: -226 },
    { key: 'mayo', src: '/media/brisket/layer-1-mayo.webp', ratio: 0.1083, visFrac: 0.4491, dropDelay: 1.24, stackY: -50, expY: -136 },
    { key: 'lettuce', src: '/media/brisket/layer-2-lettuce.webp', ratio: 0.1597, visFrac: 0.5127, dropDelay: 1.0, stackY: -24, expY: -66 },
    { key: 'onions', src: '/media/brisket/layer-3-onions.webp', ratio: 0.1403, visFrac: 0.4745, dropDelay: 0.76, stackY: 0, expY: 8 },
    { key: 'cheddar', src: '/media/brisket/layer-4-cheddar.webp', ratio: 0.15, visFrac: 0.5058, dropDelay: 0.52, stackY: 22, expY: 78 },
    { key: 'brisket', src: '/media/brisket/layer-5-brisket.webp', ratio: 0.1972, visFrac: 0.5058, dropDelay: 0.28, stackY: 50, expY: 162 },
    { key: 'bottom-bun', src: '/media/brisket/layer-6-bottom-bun.webp', ratio: 0.1806, visFrac: 0.4884, dropDelay: 0.0, stackY: 98, expY: 258 },
  ] satisfies LayerSpec[],
} as const;

const INGREDIENT_LABELS = [
  { name: 'Bicolour Brioche', sub: 'Golden top, black charcoal heel' },
  { name: 'Flavoured Mayo', sub: 'Flavoured mayonnaise' },
  { name: 'Iceberg Lettuce', sub: 'Crunchy iceberg' },
  { name: 'Caramelised Onions', sub: 'Golden caramelised onions' },
  { name: 'Wyke Cheddar', sub: 'Peppery cheddar' },
  { name: 'Pulled Brisket', sub: 'Slow-cooked pulled beef' },
] as const;

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seg = (v: number, a: number, b: number) => clamp((v - a) / (b - a), 0, 1);
const smoothstep = (t: number) => t * t * (3 - 2 * t);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function updateUiBlock(
  el: HTMLElement | null,
  alpha: number,
  translateY = 0,
  extraTransform = '',
) {
  if (!el) return;
  const a = clamp(alpha, 0, 1);
  el.style.opacity = a.toFixed(3);
  el.style.visibility = a <= 0.004 ? 'hidden' : 'visible';
  el.style.transform = `${extraTransform}translate3d(0, ${translateY.toFixed(1)}px, 0)`.trim();
}

export function BlackBrisketStory() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const leadersRef = useRef<SVGSVGElement>(null);
  const s1aRef = useRef<HTMLDivElement>(null);
  const s1bRef = useRef<HTMLDivElement>(null);
  const s2tRef = useRef<HTMLDivElement>(null);
  const s3tRef = useRef<HTMLDivElement>(null);
  const s3ActionsRef = useRef<HTMLDivElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dashRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const stageEl = stageRef.current;
    const canvas = canvasRef.current;
    const leadersSvg = leadersRef.current;
    if (!stageEl || !canvas || !leadersSvg) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = window.innerWidth;
    let H = window.innerHeight;
    let isMobile = W <= 820;
    let u = 1;
    let dpr = 1;

    let smoothS = 0;
    let introDone = reducedMotion;
    let introStartMs = performance.now();
    let lastFrameMs = introStartMs;
    let rafId = 0;
    let disposed = false;

    const images: {
      hero: HTMLImageElement | null;
      endBg: HTMLImageElement | null;
      layers: (HTMLImageElement | null)[];
    } = {
      hero: null,
      endBg: null,
      layers: new Array(CONFIG.LAYERS.length).fill(null),
    };

    // Build SVG leader lines + anchor dots once
    leadersSvg.replaceChildren();
    const lineNodes = INGREDIENT_LABELS.map(() => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('stroke', CONFIG.INK);
      line.setAttribute('stroke-width', '1.25');
      line.setAttribute('stroke-opacity', '0.88');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('fill', CONFIG.ACCENT);
      g.appendChild(line);
      g.appendChild(dot);
      leadersSvg.appendChild(g);
      return { g, line, dot };
    });

    function updateMetrics() {
      if (!stageEl || !canvas || !leadersSvg || !ctx) return;
      const rect = stageEl.getBoundingClientRect();
      W = Math.max(320, Math.round(rect.width || window.innerWidth));
      H = Math.max(400, Math.round(rect.height || window.innerHeight));
      isMobile = W <= 820;
      u = isMobile ? 1 : Math.min(W / 1440, H / 810);
      document.documentElement.style.setProperty('--u', `${u.toFixed(4)}px`);

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      leadersSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      for (const n of lineNodes) {
        n.dot.setAttribute('r', isMobile ? '2.5' : '3.2');
      }
    }

    function computePlinthRect() {
      const pw = isMobile ? W * 1.12 : 1440 * u;
      const ph = pw * (756 / 1344);
      const px = (W - pw) / 2;
      const py = isMobile ? H * 0.62 - ph * 0.44 : (H - 810 * u) / 2 + (810 * u - ph) / 2;
      return { x: px, y: py, w: pw, h: ph };
    }

    function drawPlinthFeathered(
      pRect: { x: number; y: number; w: number; h: number },
      alpha: number,
    ) {
      if (!ctx || !images.endBg || alpha <= 0.004) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(images.endBg, pRect.x, pRect.y, pRect.w, pRect.h);
      ctx.restore();

      const fhTop = pRect.h * 0.22;
      const gTop = ctx.createLinearGradient(0, pRect.y, 0, pRect.y + fhTop);
      gTop.addColorStop(0, CONFIG.BG);
      gTop.addColorStop(1, 'rgba(17,14,9,0)');
      ctx.fillStyle = gTop;
      ctx.fillRect(pRect.x - 2, pRect.y - 2, pRect.w + 4, fhTop + 2);

      const fhBot = pRect.h * 0.2;
      const gBot = ctx.createLinearGradient(0, pRect.y + pRect.h, 0, pRect.y + pRect.h - fhBot);
      gBot.addColorStop(0, CONFIG.BG);
      gBot.addColorStop(1, 'rgba(17,14,9,0)');
      ctx.fillStyle = gBot;
      ctx.fillRect(pRect.x - 2, pRect.y + pRect.h - fhBot, pRect.w + 4, fhBot + 2);

      const fw = pRect.w * 0.08;
      const gL = ctx.createLinearGradient(pRect.x, 0, pRect.x + fw, 0);
      gL.addColorStop(0, CONFIG.BG);
      gL.addColorStop(1, 'rgba(17,14,9,0)');
      ctx.fillStyle = gL;
      ctx.fillRect(pRect.x - 2, pRect.y, fw + 2, pRect.h);

      const gR = ctx.createLinearGradient(pRect.x + pRect.w, 0, pRect.x + pRect.w - fw, 0);
      gR.addColorStop(0, CONFIG.BG);
      gR.addColorStop(1, 'rgba(17,14,9,0)');
      ctx.fillStyle = gR;
      ctx.fillRect(pRect.x + pRect.w - fw, pRect.y, fw + 2, pRect.h);
    }

    function updateLabelOverlay(s: number, layerMetrics: LayerMetric[]) {
      const labelsFadeOut = 1 - smoothstep(seg(s, 0.555, 0.585));

      for (let i = 0; i < INGREDIENT_LABELS.length; i += 1) {
        const el = labelRefs.current[i];
        const node = lineNodes[i];
        const lm = layerMetrics[i];
        if (!el || !node || !lm) continue;

        const startIn = 0.36 + i * 0.011;
        const endIn = 0.405 + i * 0.011;
        const fadeIn = smoothstep(seg(s, startIn, endIn));
        const growT = easeOutCubic(seg(s, startIn, endIn));
        const alpha = fadeIn * labelsFadeOut;

        if (alpha <= 0.004) {
          el.style.visibility = 'hidden';
          el.style.opacity = '0';
          node.g.style.visibility = 'hidden';
          continue;
        }

        const isLeft = i % 2 === 0;
        const targetY = lm.y;
        const visHalfW = lm.visW * 0.5;
        const dotGap = isMobile ? 6 : 12 * u;
        const startX = isLeft ? lm.cx - visHalfW - dotGap : lm.cx + visHalfW + dotGap;

        const pad = 12;
        const textGap = isMobile ? 6 : 14 * u;
        const endX = isMobile
          ? isLeft
            ? Math.max(pad + 96, startX - (W < 500 ? 18 : 48))
            : Math.min(W - pad - 96, startX + (W < 500 ? 18 : 48))
          : isLeft
            ? W / 2 - 260 * u
            : W / 2 + 260 * u;

        const lineLenFrac = lerp(0.2, 1.0, growT);
        const curEndX = lerp(startX, endX, lineLenFrac);

        node.g.style.visibility = 'visible';
        node.g.style.opacity = alpha.toFixed(3);
        node.line.setAttribute('x1', startX.toFixed(1));
        node.line.setAttribute('y1', targetY.toFixed(1));
        node.line.setAttribute('x2', curEndX.toFixed(1));
        node.line.setAttribute('y2', targetY.toFixed(1));
        node.dot.setAttribute('cx', startX.toFixed(1));
        node.dot.setAttribute('cy', targetY.toFixed(1));

        el.style.visibility = 'visible';
        el.style.opacity = alpha.toFixed(3);
        el.style.top = `${targetY.toFixed(1)}px`;
        if (isMobile) {
          const availW = isLeft
            ? Math.max(72, endX - textGap - pad)
            : Math.max(72, W - pad - (endX + textGap));
          el.style.maxWidth = `${availW.toFixed(0)}px`;
        } else {
          el.style.maxWidth = '';
        }
        el.style.left = `${(isLeft ? endX - textGap : endX + textGap).toFixed(1)}px`;
      }
    }

    function renderFrame(s: number, nowMs: number) {
      if (!ctx) return;
      ctx.fillStyle = CONFIG.BG;
      ctx.fillRect(0, 0, W, H);

      const plateAlpha = smoothstep(seg(s, 0.76, 0.84));
      if (plateAlpha > 0.004) {
        drawPlinthFeathered(computePlinthRect(), plateAlpha);
      }

      const introActive = !reducedMotion && !introDone && s < 0.002;
      const introSec = introActive
        ? clamp((nowMs - introStartMs) / 1000, 0, CONFIG.INTRO_DURATION_S)
        : CONFIG.INTRO_DURATION_S;

      const glowAlpha = (1 - smoothstep(seg(s, 0.72, 0.85))) * 0.44;
      if (glowAlpha > 0.01) {
        const gr = Math.min(W, H) * (isMobile ? 0.62 : 0.48);
        const gx = W / 2;
        const gy = H * (isMobile ? 0.5 : 0.52);
        const rad = ctx.createRadialGradient(gx, gy, gr * 0.08, gx, gy, gr);
        rad.addColorStop(0, `rgba(217, 164, 65, ${(glowAlpha * 0.55).toFixed(3)})`);
        rad.addColorStop(0.55, `rgba(113, 61, 37, ${(glowAlpha * 0.25).toFixed(3)})`);
        rad.addColorStop(1, 'rgba(17, 14, 9, 0)');
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, W, H);
      }

      const kIntroHero = introActive ? smoothstep(seg(introSec, 3.2, 3.9)) : 1;
      const kOpenHandoff = smoothstep(seg(s, 0.215, 0.255));
      const kExplode = easeInOutCubic(seg(s, 0.24, 0.39));
      const kClose = easeInOutCubic(seg(s, 0.56, 0.64));
      const kCloseHandoff = smoothstep(seg(s, 0.615, 0.65));
      const kLand = easeInOutCubic(seg(s, 0.75, 0.85));
      const explodeAmount = clamp(kExplode * (1 - kClose), 0, 1);

      const cx = W / 2;
      const explodeCyShift = isMobile ? (W < 500 ? 12 : 24) : 36 * u;
      const baseCy = (isMobile ? H * 0.49 : H / 2 + 12 * u) + explodeCyShift * explodeAmount;

      const isNarrowPhone = isMobile && W < 500;
      const layerRefW = isNarrowPhone
        ? Math.min(W * 0.72, 272)
        : isMobile
          ? Math.min(W * 0.76, 540)
          : 590 * u;

      const heroBaseSize = isMobile ? Math.min(W * 0.76, 360) : 460 * u;

      let heroAlpha: number;
      let layerAlpha: number;
      if (introActive) {
        heroAlpha = kIntroHero;
        layerAlpha = 1 - kIntroHero;
      } else if (s < 0.26) {
        heroAlpha = 1 - kOpenHandoff;
        layerAlpha = kOpenHandoff;
      } else if (s < 0.61) {
        heroAlpha = 0;
        layerAlpha = 1;
      } else {
        heroAlpha = kCloseHandoff;
        layerAlpha = 1 - kCloseHandoff;
      }

      const layerMetrics: LayerMetric[] = [];
      const stackUnit = isNarrowPhone ? 0.68 : isMobile ? 0.84 : 0.9 * u;
      const expUnit = isNarrowPhone ? 0.74 : isMobile ? 0.88 : 0.85 * u;
      const layerGroupScale = lerp(0.94, 1.0, explodeAmount);

      if (layerAlpha > 0.005) {
        for (let i = CONFIG.LAYERS.length - 1; i >= 0; i -= 1) {
          const spec = CONFIG.LAYERS[i];
          if (!spec) continue;
          const img = images.layers[i];
          const drawW = layerRefW * layerGroupScale;
          const drawH = drawW * spec.ratio;
          const visW = drawW * spec.visFrac;

          let yOffset: number;
          if (introActive) {
            const localT = clamp((introSec - spec.dropDelay) / 1.15, 0, 1);
            const easedDrop = easeOutBack(localT);
            const hover = Math.sin(introSec * 2.2 + i * 0.6) * 5 * (1 - localT);
            const startOffset =
              spec.expY * expUnit - (1 - localT) * (i === 6 ? 0 : isMobile ? 54 : 72 * u);
            yOffset = lerp(startOffset, spec.stackY * stackUnit, easedDrop) + hover;
          } else {
            yOffset = lerp(spec.stackY * stackUnit, spec.expY * expUnit, explodeAmount);
          }

          const cyLayer = baseCy + yOffset;
          layerMetrics[i] = { cx, y: cyLayer, drawW, drawH, visW };

          if (img) {
            ctx.save();
            ctx.globalAlpha = layerAlpha;
            ctx.drawImage(img, cx - drawW / 2, cyLayer - drawH / 2, drawW, drawH);
            ctx.restore();
          }
        }
      } else {
        for (let i = 0; i < CONFIG.LAYERS.length; i += 1) {
          const spec = CONFIG.LAYERS[i];
          if (!spec) continue;
          const drawW = layerRefW;
          layerMetrics[i] = {
            cx,
            y: baseCy + spec.expY * expUnit,
            drawW,
            drawH: drawW * spec.ratio,
            visW: drawW * spec.visFrac,
          };
        }
      }

      if (heroAlpha > 0.005 && images.hero) {
        const pushS1 = s < 0.26 ? Math.sin(seg(s, 0.0, 0.25) * Math.PI * 0.5) * 0.16 : 0;
        const pushS2 = s >= 0.61 ? Math.sin(seg(s, 0.63, 0.755) * Math.PI) * 0.22 : 0;
        const heroStartSize = heroBaseSize * (1 + pushS1 + pushS2);

        const pRect = computePlinthRect();
        const heroEndSize = pRect.w * CONFIG.PLINTH.burgerWidthOnPlinthFrac;
        const heroEndCx = pRect.x + pRect.w * CONFIG.PLINTH.centerXFrac;
        const heelOffset = CONFIG.PLINTH.heroBotFrac - 0.5;
        const heroEndCy =
          pRect.y + pRect.h * CONFIG.PLINTH.topSurfaceYFrac - heroEndSize * heelOffset;

        const curSize = lerp(heroStartSize, heroEndSize, kLand);
        const curCx = lerp(cx, heroEndCx, kLand);
        const curCy = lerp(baseCy, heroEndCy, kLand);

        if (kLand > 0.08) {
          const shAlpha = smoothstep(seg(kLand, 0.15, 0.92)) * 0.82;
          const shRx = curSize * 0.34;
          const shRy = curSize * 0.052;
          const shY = curCy + curSize * heelOffset;
          ctx.save();
          const shG = ctx.createRadialGradient(curCx, shY, shRx * 0.12, curCx, shY, shRx);
          shG.addColorStop(0, `rgba(0, 0, 0, ${shAlpha.toFixed(3)})`);
          shG.addColorStop(0.55, `rgba(0, 0, 0, ${(shAlpha * 0.48).toFixed(3)})`);
          shG.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.translate(curCx, shY);
          ctx.scale(1, shRy / shRx);
          ctx.fillStyle = shG;
          ctx.beginPath();
          ctx.arc(0, 0, shRx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = heroAlpha;
        ctx.drawImage(images.hero, curCx - curSize / 2, curCy - curSize / 2, curSize, curSize);
        ctx.restore();
      }

      if (introActive && introSec >= CONFIG.INTRO_DURATION_S) {
        introDone = true;
      }

      // Sync UI opacity & visibility to the single scroll value `s`
      const s1Alpha = 1 - smoothstep(seg(s, 0.02, 0.085));
      const s1Drift = -seg(s, 0, 0.1) * (isMobile ? 32 : 58 * u);
      updateUiBlock(s1aRef.current, s1Alpha, s1Drift);
      updateUiBlock(s1bRef.current, s1Alpha, s1Drift);
      updateUiBlock(scrollHintRef.current, 1 - smoothstep(seg(s, 0.01, 0.06)), 0, 'translateX(-50%) ');

      const s2In = smoothstep(seg(s, 0.06, 0.12));
      const s2Out = 1 - smoothstep(seg(s, 0.6, 0.72));
      const s2Rise = (1 - easeOutCubic(seg(s, 0.06, 0.13))) * (isMobile ? 16 : 26 * u);
      const s2Exit = -easeInOutCubic(seg(s, 0.6, 0.72)) * H * 0.24;
      updateUiBlock(s2tRef.current, s2In * s2Out, s2Rise + s2Exit, 'translateX(-50%) ');

      updateLabelOverlay(s, layerMetrics);

      const s3Alpha = smoothstep(seg(s, 0.8, 0.88));
      const s3Rise = (1 - easeOutCubic(seg(s, 0.8, 0.88))) * (isMobile ? 18 : 30 * u);
      updateUiBlock(s3tRef.current, s3Alpha, s3Rise);

      const s3BtnAlpha = smoothstep(seg(s, 0.84, 0.91));
      updateUiBlock(s3ActionsRef.current, s3BtnAlpha, (1 - easeOutCubic(seg(s, 0.84, 0.91))) * 14);

      const activeIdx = s < 0.1 ? 0 : s < 0.74 ? 1 : 2;
      dashRefs.current.forEach((span, idx) => {
        span?.classList.toggle('is-active', idx === activeIdx);
      });
    }

    function tick(nowMs: number) {
      if (disposed) return;
      const dt = Math.min(64, Math.max(1, nowMs - lastFrameMs));
      lastFrameMs = nowMs;

      const scrollSpan = isMobile ? 4.8 * H : 6.0 * H;
      const sTarget = clamp(
        (window.scrollY || document.documentElement.scrollTop || 0) / Math.max(1, scrollSpan),
        0,
        1,
      );

      if (sTarget > 0.002 && !introDone) introDone = true;

      if (reducedMotion) {
        smoothS = sTarget;
      } else {
        smoothS += (sTarget - smoothS) * (1 - Math.exp(-dt / 120));
        if (Math.abs(sTarget - smoothS) < 0.0002) smoothS = sTarget;
      }

      renderFrame(smoothS, nowMs);
      rafId = requestAnimationFrame(tick);
    }

    const onResize = () => {
      updateMetrics();
      renderFrame(smoothS, performance.now());
    };

    updateMetrics();
    window.addEventListener('resize', onResize);

    Promise.all([
      loadImage(CONFIG.HERO_SRC),
      loadImage(CONFIG.END_BG_SRC),
      ...CONFIG.LAYERS.map((layer) => loadImage(layer.src)),
    ]).then(([hero, endBg, ...layers]) => {
      if (disposed) return;
      images.hero = hero;
      images.endBg = endBg;
      images.layers = layers;
      stageEl.classList.add('is-ready');
      introStartMs = performance.now();
      lastFrameMs = introStartMs;
      rafId = requestAnimationFrame(tick);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <>
      {/* Minimal header: only brand mark + direct 1-click links to Pepsi 3D & Menu 3D */}
      <header className="bb-nav" role="banner">
        <Link href="/" className="bb-nav-brand" aria-label="Black & White Burger Home">
          <svg
            style={{ width: 'calc(30 * var(--u))', height: 'calc(30 * var(--u))' }}
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
          >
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
          <span className="bb-nav-brand-text">Black &amp; White Burger</span>
        </Link>

        <nav className="bb-nav-actions" aria-label="Primary navigation">
          <Link href="/item/pepsi" className="bb-nav-link">
            Pepsi 3D
          </Link>
          <Link href="/menu" className="bb-nav-pill">
            <span>See Menu 3D</span>
            <ArrowSvg />
          </Link>
        </nav>
      </header>

      <main>
        <section className="bb-story" aria-label="Black Brisket scroll story">
          <div ref={stageRef} className="bb-stage">
            <canvas
              ref={canvasRef}
              className="bb-canvas"
              aria-label="Black Brisket burger with golden brioche top and black charcoal bottom"
            />

            {/* Section 1 — The Brisket */}
            <div className="bb-ui">
              <div ref={s1aRef} className="bb-s1a">
                <p className="bb-eb">Black Brisket</p>
                <h1 className="bb-h">
                  The Art Of
                  <br />
                  Pulled
                  <br />
                  Beef.
                </h1>
                <div className="bb-s1a-actions">
                  <Link href="/menu" className="bb-btn bb-btn--solid">
                    <span>See Menu 3D</span>
                    <ArrowSvg />
                  </Link>
                  <Link href="/item/pepsi" className="bb-btn bb-btn--ghost">
                    <span>Pepsi in 3D &amp; AR</span>
                    <ArrowSvg />
                  </Link>
                </div>
              </div>

              <div ref={s1bRef} className="bb-s1b">
                <h2 className="bb-h">
                  Slow Cooked.
                  <br />
                  Rich Flavour.
                </h2>
                <p className="bb-p">
                  Golden brioche top, pulled beef brisket, caramelised onions, peppered cheddar, iceberg lettuce and black charcoal heel.
                </p>
                <div className="bb-s1b-mobile-cta">
                  <Link href="/menu" className="bb-btn bb-btn--solid">
                    <span>See Menu 3D</span>
                    <ArrowSvg />
                  </Link>
                  <Link href="/item/pepsi" className="bb-btn bb-btn--ghost">
                    <span>Pepsi 3D</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Section 2 — The Build */}
            <div className="bb-ui">
              <div ref={s2tRef} className="bb-s2t">
                <p className="bb-eb">The Build</p>
                <h2 className="bb-h">Every Layer Matters.</h2>
              </div>

              <svg ref={leadersRef} className="bb-leaders" aria-hidden="true" />

              {INGREDIENT_LABELS.map((item, idx) => (
                <div
                  key={item.name}
                  ref={(el) => {
                    labelRefs.current[idx] = el;
                  }}
                  className={`bb-lab ${idx % 2 === 0 ? 'bb-lab--left' : 'bb-lab--right'}`}
                >
                  <span className="bb-lab__name">{item.name}</span>
                  <span className="bb-lab__sub">{item.sub}</span>
                </div>
              ))}
            </div>

            {/* Section 3 — The Experience */}
            <div className="bb-ui">
              <div ref={s3tRef} className="bb-s3t">
                <h2 className="bb-h">
                  Not Just A Burger.
                  <br />
                  A Brisket Experience.
                </h2>
                <p className="bb-s3-italic">Meet the Black Brisket.</p>
                <p className="bb-s3-price">
                  From €14.90
                  <span className="bb-s3-note">
                    Indicative starting price — confirm per restaurant location
                  </span>
                </p>
                <div ref={s3ActionsRef} className="bb-s3-actions">
                  <Link href="/menu" className="bb-btn bb-btn--solid">
                    <span>See Menu 3D</span>
                    <ArrowSvg />
                  </Link>
                  <Link href="/item/pepsi" className="bb-btn bb-btn--ghost">
                    <span>Pepsi 3D &amp; AR</span>
                    <ArrowSvg />
                  </Link>
                </div>
              </div>
            </div>

            <div ref={scrollHintRef} className="bb-scroll-hint">
              Scroll to explore
            </div>

            <div className="bb-dash" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  ref={(el) => {
                    dashRefs.current[i] = el;
                  }}
                  className={i === 0 ? 'is-active' : undefined}
                />
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

function ArrowSvg() {
  return (
    <svg
      viewBox="0 0 22 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      style={{ width: 'calc(18 * var(--u))', height: 'calc(10 * var(--u))', flex: 'none' }}
      aria-hidden="true"
    >
      <path d="M0 6h20M15 1l5 5-5 5" />
    </svg>
  );
}
