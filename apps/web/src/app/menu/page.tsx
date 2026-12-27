"use client";
import { useEffect, useRef, useState } from "react";
import type { ModelViewerElement } from "@/features/ar/model-viewer";
import s from "./menu.module.css";

const items = [
  [
    "Original",
    "smash-west-coast.png",
    "Pain doré, double smash et cheddar.",
    "Golden bun, double smash and cheddar.",
  ],
  [
    "Big Smash",
    "Big-smash.webp",
    "Pain noir, smash, cornichons et salade.",
    "Black bun, smash patties, pickles and lettuce.",
  ],
  [
    "West Coast",
    "West-coast.webp",
    "Pain aux graines, cheddar et salade.",
    "Seeded bun, cheddar and lettuce.",
  ],
] as const;
export default function Menu() {
  const [index, select] = useState(0),
    [en, english] = useState(false);
  const [mode, setMode] = useState<"photo" | "loading" | "ready" | "error">(
    "photo",
  );
  const [panel, show] = useState(""),
    [pending, request] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    viewer = useRef<ModelViewerElement>(null);
  const [name, file, fr, eng] = items[index]!;
  const t = (a: string, b: string) => (en ? b : a);
  function choose(i: number) {
    select(i);
    setMode("photo");
    request(false);
    dialog.current?.close();
  }
  function open(key: string) {
    show(key);
    dialog.current?.showModal();
  }
  useEffect(() => {
    if (mode !== "loading") return;
    const el = viewer.current!;
    const fail = () => {
      setMode("error");
      request(false);
    };
    const ready = () => setMode("ready");
    el.addEventListener("load", ready);
    el.addEventListener("error", fail);
    import("@google/model-viewer").catch(fail);
    const timer = setTimeout(fail, 30000);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("load", ready);
      el.removeEventListener("error", fail);
    };
  }, [mode, index]);
  useEffect(() => {
    const el = viewer.current;
    if (mode !== "ready" || !el) return;
    const status = (event: Event) => {
      if ((event as CustomEvent).detail.status === "failed") open("ar");
    };
    el.addEventListener("ar-status", status);
    if (pending && !el.canActivateAR) {
      request(false);
      open("ar");
    }
    return () => el.removeEventListener("ar-status", status);
  }, [mode, pending]);
  async function place() {
    if (mode !== "ready") {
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
    <main className={s.root} lang={en ? "en" : "fr"}>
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
        <div className={s.product}>
          {mode !== "ready" && (
            <button
              key={file}
              aria-label={name + " 3D"}
              className={s.photo}
              style={{
                backgroundImage: "url(/media/" + file + ")",
                top: index === 0 ? "44%" : "49%",
              }}
              onClick={() => setMode("loading")}
            />
          )}
          {(mode === "loading" || mode === "ready") && (
            <model-viewer
              key={"model-" + file}
              ref={viewer}
              src={"/models/" + file.split(".")[0] + ".glb"}
              alt={name}
              camera-controls
              ar
              ar-modes="webxr scene-viewer quick-look"
              ar-scale="fixed"
              shadow-intensity="1"
              camera-orbit="0deg 84deg auto"
              interaction-prompt="none"
              style={{ visibility: mode === "ready" ? "visible" : "hidden" }}
            >
              <span slot="ar-button" />
            </model-viewer>
          )}
        </div>
        <button
          className={s.spin}
          onClick={() =>
            mode === "ready" ? choose(index) : setMode("loading")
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
            "Photo"
          ) : (
            t("Réessayer en 3D", "Retry 3D")
          )}
        </button>
      </section>
      <section className={s.tray}>
        <div className={s.row}>
          <h1 aria-live="polite">{name}</h1>
          <button aria-label="Info" onClick={() => open("info")}>
            <span>i</span>
          </button>
        </div>
        <div className={s.cards}>
          {items.map(([label], i) => (
            <button
              key={label}
              aria-label={label}
              aria-pressed={i === index}
              onClick={() => choose(i)}
            >
              <span style={{ backgroundPositionX: [8.5, 50, 91.5][i] + "%" }} />
            </button>
          ))}
        </div>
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
      </section>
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
            {items.map(([label], i) => (
              <button key={label} onClick={() => choose(i)}>
                {label}
              </button>
            ))}
            <a href="/item/pepsi">Pepsi · 3D</a>
            <a href="/welcome">{t("Accueil", "Welcome")}</a>
          </nav>
        ) : panel === "info" ? (
          <>
            <p>{en ? eng : fr}</p>
            <p>
              {t(
                "Aperçu 3D estimé à partir d’une photo. Diamètre indicatif de 12 cm.",
                "3D preview estimated from one photo. Approximate diameter of 12 cm.",
              )}
            </p>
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
