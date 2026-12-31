"use client";
import { useEffect, useRef, useState } from "react";
import type { ModelViewerElement } from "@/features/ar/model-viewer";
import s from "./menu.module.css";

import { burgers as items, type Burger } from "@/data/burgers";
import { useId, useCallback } from "react";
import dynamic from "next/dynamic";
const WestCoast = dynamic(() => import("./WestCoast"), { ssr: false });
const WEST = "west-coast-web";

function Thumbnail({ item }: { item: Burger }) {
  const id = useId();
  return (
    <svg
      viewBox={item.category === "Kiddie" ? "44 61 119 119" : "16 27 180 157"}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={id}>
          <path d={item.outline} />
        </clipPath>
      </defs>
      <image
        href={"/media/" + item.file}
        width="210"
        height="210"
        clipPath={"url(#" + id + ")"}
      />
    </svg>
  );
}
function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ transform: back ? "rotate(180deg)" : undefined }}
    >
      <path d="M4 12h16M13 5l7 7-7 7" />
    </svg>
  );
}
const wrap = (i: number) => (i + items.length) % items.length;
export default function Menu() {
  const [index, select] = useState(0),
    [en, english] = useState(false);
  const [mode, setMode] = useState<"photo" | "loading" | "ready" | "error">(
    items[0]?.model === WEST ? "loading" : "photo",
  );
  const [panel, show] = useState(""),
    [pending, request] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    viewer = useRef<ModelViewerElement>(null);

  const current = items[index]!;
  const { name, file, fr, en: eng, model, category } = current;
  const isWest = model === WEST;
  const [expanded, setExpanded] = useState(false);
  const toggle = () => setExpanded((value) => !value);
  const loaded = useCallback(() => setMode("ready"), []);
  const failure = useCallback(() => setMode("error"), []);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (
        dialog.current?.open ||
        event.target === viewer.current ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey
      )
        return;
      if (event.key === "Escape") setExpanded(false);
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        choose(wrap(index + (event.key === "ArrowRight" ? 1 : -1)));
      }
    }
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, [index]);
  const swipe = {
    onTouchStart: (event: React.TouchEvent) => {
      swiped.current = false;
      const touch = event.touches[0];
      gesture.current =
        touch && event.touches.length === 1
          ? { x: touch.clientX, y: touch.clientY }
          : null;
    },
    onTouchEnd: (event: React.TouchEvent) => {
      const start = gesture.current,
        end = event.changedTouches[0];
      gesture.current = null;
      if (!start || !end) return;
      const dx = end.clientX - start.x,
        dy = end.clientY - start.y;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        swiped.current = true;
        choose(wrap(index + (dx < 0 ? 1 : -1)));
      }
    },
    onClickCapture: (event: React.MouseEvent) => {
      if (swiped.current && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
        swiped.current = false;
      }
    },
    onPointerDown: () => {
      swiped.current = false;
    },
  };

  const t = (a: string, b: string) => (en ? b : a);
  function choose(i: number) {
    if (i === index && isWest && mode === "ready") {
      dialog.current?.close();
      return;
    }
    select(i);
    setExpanded(false);
    setMode(items[i]?.model === WEST ? "loading" : "photo");
    request(false);
    dialog.current?.close();
  }
  function open(key: string) {
    show(key);
    dialog.current?.showModal();
  }
  useEffect(() => {
    if (isWest) {
      const camera = viewer.current;
      // Only WebXR needs the GLB decoded locally before the launch gesture.
      import("@google/model-viewer")
        .then(async () => {
          const xr = (
            navigator as Navigator & {
              xr?: { isSessionSupported: (mode: string) => Promise<boolean> };
            }
          ).xr;
          if (
            camera &&
            (await xr?.isSessionSupported("immersive-ar")) &&
            viewer.current === camera
          ) {
            camera.loading = "eager";
          }
        })
        .catch(() => request(false));
      return;
    }
    if (mode !== "loading") return;
    const el = viewer.current!;
    const fail = () => {
      setMode("error");
      request(false);
    };
    const ready = () => setMode("ready");
    if (el.matches(":defined") && "loaded" in el && el.loaded) {
      ready();
      return;
    }
    el.addEventListener("load", ready);
    el.addEventListener("error", fail);
    import("@google/model-viewer").catch(() => {
      if (viewer.current === el) fail();
    });
    const timer = setTimeout(fail, 30000);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("load", ready);
      el.removeEventListener("error", fail);
    };
  }, [mode, index, isWest]);
  useEffect(() => {
    const el = viewer.current;
    if ((!isWest && mode !== "ready") || !el) return;
    const status = (event: Event) => {
      if ((event as CustomEvent).detail.status === "failed") open("ar");
    };
    el.addEventListener("ar-status", status);
    if (pending && !el.canActivateAR) {
      request(false);
      open("ar");
    }
    return () => el.removeEventListener("ar-status", status);
  }, [mode, pending, isWest]);
  async function place() {
    if (!isWest && mode !== "ready") {
      request(true);
      setMode("loading");
      return;
    }
    request(false);
    if (!viewer.current?.canActivateAR) return open("ar");
    try {
      await viewer.current.activateAR?.();
    } catch {
      open("ar");
    }
  }
  return (
    <main
      className={s.root}
      data-expanded={isWest && expanded}
      lang={en ? "en" : "fr"}
    >
      <section className={s.stage}>
        <header>
          <button aria-label="Menu" onClick={() => open("menu")}>
            <svg width="25" height="25" viewBox="0 0 25 25">
              {[0, 14].map((x) =>
                [0, 14].map((y) => (
                  <rect
                    key={x + y * 30}
                    x={x}
                    y={y}
                    width="11"
                    height="11"
                    rx="2"
                  />
                )),
              )}
            </svg>
          </button>
          <div className={s.logo}>
            BLACK &amp; WHITE<span>BURGER</span>
          </div>
          <button
            onClick={() => english(!en)}
            aria-label={t("Switch to English", "Passer en français")}
          >
            {en ? "EN" : "FR"}{" "}
            <svg width="15" height="10">
              <path
                d="M1 1L7.5 8 14 1"
                stroke="currentColor"
                strokeWidth="2.5"
                fill="none"
              />
            </svg>
          </button>
        </header>
        <div className={s.product} {...(mode === "ready" ? {} : swipe)}>
          {mode !== "ready" && (
            <div
              key={file}
              className={s.photo}
              style={{
                backgroundImage: "url(/media/" + file + ")",
                top:
                  category === "Kiddie"
                    ? "41%"
                    : category === "Smash"
                      ? "44%"
                      : "49%",
              }}
              role="img"
              aria-label={name}
            >
              {model && (
                <button
                  aria-label={name + " 3D"}
                  onClick={() => setMode("loading")}
                />
              )}
            </div>
          )}
          {isWest && (
            <>
              {/* Isolated camera scene. This viewer never receives the web GLB or any labels. */}
              <model-viewer
                key="clean-ar"
                ref={viewer}
                src="/models/west-coast-ar.glb?v=5.1"
                ios-src="/models/west-coast-ar.usdz?v=5.1"
                alt="West Coast"
                ar
                ar-scale="fixed"
                ar-modes="webxr scene-viewer quick-look"
                interaction-prompt="none"
                className={s.camera}
                reveal="manual"
                loading="lazy"
                shadow-intensity="1"
              >
                <span slot="ar-button" />
              </model-viewer>
              {(mode === "loading" || mode === "ready") && (
                <WestCoast
                  url="/models/west-coast-mobile.glb?v=6.0-47308d0c"
                  expanded={expanded}
                  en={en}
                  onToggle={toggle}
                  onLoad={loaded}
                  onFailure={failure}
                />
              )}
            </>
          )}
          {model && !isWest && (mode === "loading" || mode === "ready") && (
            <model-viewer
              key={"model-" + file}
              ref={viewer}
              src={"/models/" + model + ".glb"}
              alt={name}
              camera-controls
              ar
              ar-modes="webxr scene-viewer quick-look"
              ar-scale="fixed"
              shadow-intensity="1"
              camera-orbit="0deg 84deg auto"
              touch-action="pan-y"
              interaction-prompt="none"
              style={{ visibility: mode === "ready" ? "visible" : "hidden" }}
            >
              <span slot="ar-button" />
            </model-viewer>
          )}
        </div>
        <div className={s.controls}>
          <button
            className={s.arrow}
            aria-label={t("Burger précédent", "Previous burger")}
            onClick={() => choose(wrap(index - 1))}
          >
            <Arrow back />
          </button>
          {isWest && mode === "ready" ? (
            <div className={s.switches}>
              {expanded && (
                <button
                  className={s.compactAr}
                  onClick={place}
                  aria-label={t("Voir sur ma table", "View on my table")}
                  title={t("Voir sur ma table", "View on my table")}
                >
                  <svg
                    width="23"
                    height="24"
                    viewBox="0 0 30 32"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 2 28 9V23L15 30 2 23V9ZM2 9V23M2 9l13 7 13-7M15 16v14" />
                  </svg>
                </button>
              )}
              <button
                onClick={toggle}
                aria-expanded={expanded}
                className={s.reveal}
              >
                {expanded
                  ? t("Refermer", "Close")
                  : t("Voir les ingrédients", "View ingredients")}
              </button>
              <button
                onTouchEnd={(event) => {
                  const touch = event.changedTouches[0];
                  if (
                    touch &&
                    event.currentTarget.contains(
                      document.elementFromPoint(touch.clientX, touch.clientY),
                    )
                  ) {
                    event.preventDefault();
                    setExpanded(false);
                    setMode("photo");
                  }
                }}
                onClick={() => {
                  setExpanded(false);
                  setMode("photo");
                }}
                aria-label="Photo"
                title="Photo"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="9" cy="9" r="1.5" />
                  <path d="m3 18 5-5 4 4 5-6 4 5" />
                </svg>
              </button>
            </div>
          ) : model ? (
            <button
              className={s.spin}
              onClick={() =>
                mode === "ready" ? setMode("photo") : setMode("loading")
              }
            >
              {mode === "photo" ? (
                <svg width="116" viewBox="0 0 116 34">
                  <path
                    d="M20 6C-18 15 3 31 78 28l-5 -5m5 5-5 5M85 27C122 23 125 11 96 6"
                    fill="none"
                    stroke="black"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <text x="58" y="17" textAnchor="middle" fontSize="18">
                    360°
                  </text>
                </svg>
              ) : mode === "loading" ? (
                "3D…"
              ) : mode === "ready" ? (
                <>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="3" />
                    <circle cx="9" cy="9" r="1.5" />
                    <path d="m3 18 5-5 4 4 5-6 4 5" />
                  </svg>{" "}
                  Photo
                </>
              ) : (
                t("Réessayer en 3D", "Retry 3D")
              )}
            </button>
          ) : (
            <span className={s.family}>{category}</span>
          )}
          <button
            className={s.arrow}
            aria-label={t("Burger suivant", "Next burger")}
            onClick={() => choose(wrap(index + 1))}
          >
            <Arrow />
          </button>
        </div>
      </section>
      <div className={s.shelf} inert={expanded} aria-hidden={expanded}>
        <div className={s.shelfContents}>
          <section className={s.tray}>
            <div className={s.row}>
              <h1
                aria-live="polite"
                style={{
                  fontSize:
                    "min(" + Math.min(14, 142 / name.length) + "cqw, 6.6dvh)",
                }}
              >
                {name}
              </h1>
              <button aria-label="Info" onClick={() => open("info")}>
                <span>i</span>
              </button>
            </div>
            <div className={s.gallery} {...swipe}>
              <div className={s.cards}>
                {[-1, 0, 1].map((offset) => {
                  const i = wrap(index + offset);
                  const item = items[i]!;
                  return (
                    <button
                      key={offset}
                      aria-label={item.name}
                      aria-pressed={i === index}
                      onClick={() => choose(i)}
                    >
                      <Thumbnail item={item} />
                    </button>
                  );
                })}
              </div>
              <div className={s.position}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <i
                    style={{
                      transform: "translateX(" + index * 100 + "%)",
                      width: 100 / items.length + "%",
                    }}
                  />
                </div>
                <span>{items.length}</span>
              </div>
            </div>
            {model ? (
              <button
                className={s.action}
                onClick={place}
                disabled={mode === "loading"}
              >
                <svg
                  width="29"
                  height="31"
                  viewBox="0 0 30 32"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                >
                  <path d="M15 2 28 9V23L15 30 2 23V9ZM2 9l13 7 13-7M15 16v14" />
                </svg>
                {pending
                  ? mode === "loading"
                    ? t("Chargement…", "Loading…")
                    : t("Lancer la RA", "Start AR")
                  : t("Voir sur ma table", "View on my table")}
              </button>
            ) : (
              <button className={s.action} onClick={() => open("menu")}>
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 21 21"
                  aria-hidden="true"
                >
                  {[0, 12].map((x) =>
                    [0, 12].map((y) => (
                      <rect
                        key={x + y * 30}
                        x={x}
                        y={y}
                        width="9"
                        height="9"
                        rx="2"
                      />
                    )),
                  )}
                </svg>
                {t("Tous les burgers", "All burgers")}
              </button>
            )}
          </section>
        </div>
      </div>
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <button
          className={s.close}
          onClick={() => dialog.current?.close()}
          aria-label={t("Fermer", "Close")}
        >
          ×
        </button>
        <h2>{panel === "menu" ? "Menu" : name}</h2>
        {panel === "menu" ? (
          <nav>
            {(["Signatures", "Smash", "Kiddie"] as const).map((group) => (
              <section key={group}>
                <h3>{group}</h3>
                <div>
                  {items.map(
                    (item, i) =>
                      item.category === group && (
                        <button
                          key={item.file}
                          aria-pressed={i === index}
                          onClick={() => choose(i)}
                        >
                          <Thumbnail item={item} />
                          {item.name}
                        </button>
                      ),
                  )}
                </div>
              </section>
            ))}
          </nav>
        ) : panel === "info" ? (
          <>
            <p>{en ? eng : fr}</p>
            {model && (
              <p>
                {t(
                  model === WEST
                    ? "Touchez le drapeau pour découvrir les ingrédients. Diamètre du pain estimé à 11 cm."
                    : "Aperçu 3D estimé à partir d’une photo. Diamètre indicatif de 12 cm.",
                  model === WEST
                    ? "Tap the flag to see the ingredients. Estimated bun diameter of 11 cm."
                    : "3D preview estimated from one photo. Approximate diameter of 12 cm.",
                )}
              </p>
            )}
          </>
        ) : (
          <p>
            {t(
              "Pour voir ce burger sur votre table, ouvrez ce menu en HTTPS sur un téléphone compatible avec la réalité augmentée. Vous pouvez déjà faire tourner le burger ici.",
              "Open this menu over HTTPS on an AR-compatible phone to place the burger on your table. You can already rotate it here.",
            )}
          </p>
        )}
      </dialog>
    </main>
  );
}
