"use client";
import { useEffect, useRef, useState } from "react";
import type { ModelViewerElement } from "@/features/ar/model-viewer";
import s from "./menu.module.css";

import { carte as items, sections, filters, type Filter } from "@/data/carte";
import { useCallback } from "react";
import {
  canCompose,
  choices,
  money,
  cartLines,
  title,
  type Counts,
  type Line,
} from "./order";
import { Composer } from "./Composer";
import { Thumbnail } from "./Thumbnail";
import dynamic from "next/dynamic";
const WestCoast = dynamic(() => import("./WestCoast"), { ssr: false });
const WEST = "west-coast-web";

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
const storageKey = "bw-mons-panier-v1";
function Bag() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 7.5h15L21 21H3zM8.5 10V6a3.5 3.5 0 0 1 7 0v4" />
    </svg>
  );
}
export default function Menu() {
  const [cart, setCart] = useState<Counts>({});
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
      setCart(Object.fromEntries(cartLines(data).map((l) => [l.key, l.qty])));
    } catch {
      setTemporary(true);
    }
  }, []);
  const [editing, setEditing] = useState<Line>();
  const lines = cartLines(cart);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((n, l) => n + l.cents * l.qty, 0);
  function compose(line?: Line) {
    setEditing(line);
    open("compose");
  }
  function saveMeal(key: string, qty: number) {
    const next = { ...cart };
    if (editing) delete next[editing.key];
    next[key] = (next[key] ?? 0) + qty;
    save(next);
    open("cart");
  }
  function save(next: Counts) {
    setCart(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }
  function change(key: string, delta: number) {
    const next = { ...cart };
    const qty = (next[key] ?? 0) + delta;
    if (qty <= 0) delete next[key];
    else next[key] = Math.min(99, qty);
    save(next);
  }
  function add(key: string) {
    change(key, 1);
    open("cart");
  }

  const [index, select] = useState(0);
  const [filter, setFilter] = useState<Filter>("Tout");
  const list = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<"photo" | "loading" | "ready" | "error">(
    items[0]?.model === WEST ? "loading" : "photo",
  );
  const [panel, show] = useState(""),
    [pending, request] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    viewer = useRef<ModelViewerElement>(null);

  const current = items[index]!;
  const { name, file, fr, model, category, size } = current;
  const receipt = panel === "receipt";
  const options = choices.filter((c) => c.item === current);
  const family = items.filter((item) => item.category === category);
  const position = family.indexOf(current);
  const adjacent = (offset: number) =>
    items.indexOf(family[(position + offset + family.length) % family.length]!);
  const isDrink = current.filter === "Boissons";
  const isPack = current.filter === "Packs";
  const photoType = current.outline
    ? "burger"
    : current.id === "black-gmk-box"
      ? "poster"
      : category === "Desserts"
        ? "dessert"
        : isDrink
          ? "drink"
          : isPack || category === "Black & Marquise"
            ? "box"
            : "side";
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
        choose(adjacent(event.key === "ArrowRight" ? 1 : -1));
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
        choose(adjacent(dx < 0 ? 1 : -1));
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

  useEffect(() => {
    const target = new URLSearchParams(window.location.search).get("produit");
    const i = items.findIndex((item) => item.id === target);
    if (i >= 0) {
      select(i);
      setMode(
        [WEST, "frites-m"].includes(items[i]?.model ?? "")
          ? "loading"
          : "photo",
      );
    }
  }, []);
  function choose(i: number) {
    if (i === index && isWest && mode === "ready") {
      dialog.current?.close();
      return;
    }
    select(i);
    setExpanded(false);
    setMode(
      items[i]?.model === WEST || items[i]?.model === "frites-m"
        ? "loading"
        : "photo",
    );
    request(false);
    dialog.current?.close();
  }
  function open(key: string) {
    if (key === "menu") setFilter("Tout");
    if (dialog.current) dialog.current.scrollTop = 0;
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
    <main className={s.root} data-expanded={isWest && expanded} lang="fr">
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
          <span className={s.frBadge} lang="fr">
            FR
          </span>
          <button
            className={s.bag}
            onClick={() => open("cart")}
            aria-label={
              "Mon panier, " + count + " article" + (count <= 1 ? "" : "s")
            }
          >
            <Bag />
            {count > 0 && <span>{count}</span>}
          </button>
        </header>
        <div className={s.product} {...(mode === "ready" ? {} : swipe)}>
          {mode !== "ready" && (
            <div
              key={file}
              className={s.photo}
              data-photo={photoType}
              style={{
                backgroundImage: "url(/media/" + file + ")",
                top:
                  photoType === "burger"
                    ? category === "Kiddie"
                      ? "41%"
                      : category === "Smash"
                        ? "44%"
                        : "49%"
                    : photoType === "drink" || photoType === "poster"
                      ? "50%"
                      : photoType === "box"
                        ? "46%"
                        : "44%",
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
                  en={false}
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
              src={
                "/models/" +
                model +
                ".glb" +
                (model === "frites-m" ? "?v=2" : "")
              }
              alt={name}
              camera-controls
              ar
              ar-modes="webxr scene-viewer quick-look"
              ar-scale="fixed"
              shadow-intensity="1"
              exposure={model === "frites-m" ? "1.11" : undefined}
              environment-image={
                model === "frites-m" ? "/media/frites-studio.hdr" : undefined
              }
              camera-orbit={
                model === "frites-m" ? "-12deg 62deg 94%" : "0deg 84deg auto"
              }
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
            aria-label={
              current.outline ? "Burger précédent" : "Produit précédent"
            }
            onClick={() => choose(adjacent(-1))}
          >
            <Arrow back />
          </button>
          {isWest && mode === "ready" ? (
            <div className={s.switches}>
              {expanded && (
                <button
                  className={s.compactAr}
                  onClick={place}
                  aria-label="Voir sur ma table"
                  title="Voir sur ma table"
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
                {expanded ? "Refermer" : "Voir les ingrédients"}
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
                "Réessayer en 3D"
              )}
            </button>
          ) : (
            <button className={s.browse} onClick={() => open("menu")}>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2.4"
                aria-hidden="true"
              >
                <path d="M9 5h12M9 12h12M9 19h12M3 5h.3M3 12h.3M3 19h.3" />
              </svg>
              Voir la carte
            </button>
          )}
          <button
            className={s.arrow}
            aria-label={current.outline ? "Burger suivant" : "Produit suivant"}
            onClick={() => choose(adjacent(1))}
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
                    size && name.length > 17
                      ? "min(9cqw,2.65dvh)"
                      : size
                        ? "min(10cqw,4.4dvh)"
                        : "min(" +
                          Math.min(
                            14,
                            (name.length > 17 ? 265 : 142) / name.length,
                          ) +
                          "cqw, " +
                          (name.length > 17 ? "3.35" : "6.6") +
                          "dvh)",
                }}
              >
                {name}
                {size && <small className={s.size}>{size}</small>}
              </h1>
              <button aria-label="Info" onClick={() => open("info")}>
                <span>i</span>
              </button>
            </div>
            <div className={s.gallery} {...swipe}>
              <div className={s.cards} data-pair={family.length === 2}>
                {(family.length === 2
                  ? [-position, 1 - position]
                  : [-1, 0, 1]
                ).map((offset) => {
                  const i = adjacent(offset);
                  const item = items[i]!;
                  return (
                    <button
                      key={offset}
                      aria-label={title(item)}
                      data-studio={!item.outline}
                      data-drink={isDrink}
                      aria-pressed={i === index}
                      onClick={() => choose(i)}
                    >
                      <Thumbnail item={item} />
                    </button>
                  );
                })}
              </div>
              <div className={s.position}>
                <span>{String(position + 1).padStart(2, "0")}</span>
                <div>
                  <i
                    style={{
                      transform: "translateX(" + position * 100 + "%)",
                      width: 100 / family.length + "%",
                    }}
                  />
                </div>
                <span>{String(family.length).padStart(2, "0")}</span>
              </div>
            </div>
            <div className={s.actions}>
              <button
                className={s.action}
                onClick={() =>
                  canCompose(current)
                    ? compose()
                    : current.availability
                      ? open("info")
                      : options.length > 1
                        ? open("sizes")
                        : add(options[0]!.key)
                }
              >
                {!current.availability && !canCompose(current) && <Bag />}
                {canCompose(current)
                  ? "Composer mon menu"
                  : current.availability
                    ? "Disponibilité"
                    : "Ajouter au panier"}
              </button>
              {model && (
                <button
                  aria-label="Voir sur ma table"
                  title="Voir sur ma table"
                  className={s.tableButton}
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
                  <span>
                    {pending
                      ? mode === "loading"
                        ? "…"
                        : "Lancer la RA"
                      : "Voir sur ma table"}
                  </span>
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
      <dialog
        data-composer={panel === "compose"}
        data-receipt={receipt}
        data-basket={
          panel === "cart" || receipt || panel === "clear" || panel === "sizes"
        }
        ref={dialog}
        aria-labelledby="titre-dialogue"
        onClose={(event) => {
          // A queued close event can arrive after a new panel was opened.
          if (!event.currentTarget.open) show("");
        }}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <button
          className={s.close}
          onClick={() => dialog.current?.close()}
          aria-label="Fermer"
        >
          ×
        </button>
        <h2 id="titre-dialogue">
          {panel === "compose"
            ? "Composer mon menu"
            : receipt
              ? "À présenter en caisse"
              : panel === "cart"
                ? "Mon panier"
                : panel === "clear"
                  ? "Vider le panier ?"
                  : panel === "sizes"
                    ? name
                    : panel === "menu"
                      ? "Menu"
                      : panel === "ar"
                        ? "Voir sur ma table"
                        : name}
        </h2>
        {panel === "compose" ? (
          <Composer
            base={editing?.recipe.base ?? options[0]!}
            editing={editing}
            cart={cart}
            onSave={saveMeal}
          />
        ) : panel === "sizes" ? (
          <div className={s.basket}>
            <p>Choisissez le format à ajouter.</p>
            {options.map((o) => (
              <button
                key={o.key}
                className={s.primary}
                onClick={() => add(o.key)}
              >
                Ajouter · {o.label.slice(name.length + 1)} · {money(o.cents)}
              </button>
            ))}
          </div>
        ) : panel === "clear" ? (
          <div className={s.basket}>
            <button className={s.primary} onClick={() => open("cart")}>
              Garder mes articles
            </button>
            <button
              onClick={() => {
                save({});
                open("cart");
              }}
            >
              Confirmer la suppression
            </button>
          </div>
        ) : panel === "cart" || receipt ? (
          <div className={s.basket} data-lines={count > 0}>
            <p role="status">
              {!count
                ? "Votre panier est vide."
                : count +
                  " article" +
                  (count > 1 ? "s" : "") +
                  (receipt
                    ? " · Commande à confirmer et à régler en caisse."
                    : " · Prix à confirmer en caisse.")}
            </p>
            {temporary && (
              <p>Stockage indisponible. Gardez cette page ouverte.</p>
            )}
            <div
              className={s.lines}
              key={panel}
              role="region"
              aria-label="Articles sélectionnés"
              tabIndex={0}
            >
              {lines.map((line) => {
                const { item, key, label, parts, qty, cents } = line;
                return (
                  <div className={s.line} key={key}>
                    <div className={s.thumb}>
                      <Thumbnail item={item} />
                    </div>
                    <div className={s.lineText}>
                      <div className={s.lineName}>
                        {receipt && <strong>{qty} ×</strong>}
                        <span>{label}</span>
                      </div>
                      {parts.length > 0 && (
                        <div className={s.details}>
                          {parts.map((part) => (
                            <div key={part.key}>
                              <Thumbnail item={part.item} />
                              <span>
                                {part.label.replace(/^Dips /, "Dip ")}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      {item.id === "milkshake" && (
                        <small>Garniture et coulis à préciser</small>
                      )}
                      {["box-black-girly", "box-black-baddie"].includes(
                        item.id,
                      ) && <small>Boisson 33 cl à préciser</small>}
                      {!receipt && (
                        <>
                          <small>{money(qty * cents)}</small>
                          <div className={s.rowEdit}>
                            <div className={s.quantity}>
                              <button
                                aria-label={"Retirer un article · " + label}
                                onClick={() => change(key, -1)}
                              >
                                −
                              </button>
                              <span>{qty}</span>
                              <button
                                disabled={qty === 99}
                                aria-label={"Ajouter un article · " + label}
                                onClick={() => change(key, 1)}
                              >
                                +
                              </button>
                            </div>
                            {canCompose(item) && (
                              <button
                                className={s.edit}
                                aria-label={"Modifier · " + label}
                                onClick={() => compose(line)}
                              >
                                Modifier
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {count > 0 && (
              <div className={s.estimate}>
                <span>Total indicatif</span>
                <strong>{money(total)}</strong>
              </div>
            )}
            {receipt ? (
              <button className={s.primary} onClick={() => open("cart")}>
                Modifier le panier
              </button>
            ) : (
              <>
                {!!count && (
                  <button className={s.primary} onClick={() => open("receipt")}>
                    Présenter en caisse
                  </button>
                )}
                <button
                  className={count ? s.more : s.primary}
                  onClick={() => open("menu")}
                >
                  Continuer ma sélection
                </button>
                {!!count && (
                  <button className={s.clear} onClick={() => open("clear")}>
                    Vider le panier
                  </button>
                )}
              </>
            )}
          </div>
        ) : panel === "menu" ? (
          <>
            <div className={s.filters} role="group" aria-label="Catégories">
              {filters.map((label) => (
                <button
                  key={label}
                  aria-pressed={filter === label}
                  onClick={(event) => {
                    setFilter(label);
                    list.current?.scrollTo(0, 0);
                    event.currentTarget.scrollIntoView({
                      block: "nearest",
                      inline: "center",
                    });
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <nav ref={list} aria-label="Carte">
              {sections
                .filter(
                  (section) => filter === "Tout" || section.filter === filter,
                )
                .map(({ title: group }) => (
                  <section key={group}>
                    <h3>{group}</h3>
                    <div>
                      {items.map(
                        (item, i) =>
                          item.category === group && (
                            <button
                              key={item.id}
                              aria-label={title(item)}
                              aria-pressed={i === index}
                              onClick={() => choose(i)}
                            >
                              <span className={s.shot}>
                                <Thumbnail item={item} />
                                {item.model && (
                                  <span className={s.badge}>
                                    <svg
                                      viewBox="0 0 24 24"
                                      width="13"
                                      height="13"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                      fill="none"
                                      aria-hidden="true"
                                    >
                                      <path d="M12 1 22 6.5V17L12 23 2 17V6.5ZM2 6.5l10 6 10-6M12 12.5V23" />
                                    </svg>
                                    3D
                                  </span>
                                )}
                              </span>
                              <span className={s.caption}>
                                {item.name}
                                {item.size && <small>{item.size}</small>}
                              </span>
                            </button>
                          ),
                      )}
                    </div>
                  </section>
                ))}
            </nav>
          </>
        ) : panel === "info" ? (
          <>
            <img className={s.detail} src={"/media/" + file} alt="" />
            {size && <strong>{size}</strong>}
            <p>{fr}</p>
            {current.availability && <p>{current.availability}</p>}
            {current.outline && (
              <p className={s.note}>
                Pain brioché bicolore, classique et au charbon végétal. La
                disposition des deux moitiés peut varier.
              </p>
            )}
            <a
              className={s.source}
              href="https://bnwburger.com/la-carte/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Carte officielle et allergènes ↗
            </a>
            {model && (
              <p>
                {model === WEST
                  ? "Touchez le drapeau pour découvrir les ingrédients. Diamètre du pain estimé à 11 cm."
                  : model === "frites-m"
                    ? "Boîte reconstituée à partir de photos. Largeur estimée à 10,4 cm. Portion indicative."
                    : "Aperçu 3D estimé à partir d’une photo. Diamètre indicatif de 12 cm."}
              </p>
            )}
          </>
        ) : (
          <p>
            Pour voir ce produit sur votre table, ouvrez ce menu en HTTPS sur un
            téléphone compatible avec la réalité augmentée. Vous pouvez déjà
            faire tourner le produit ici.
          </p>
        )}
      </dialog>
    </main>
  );
}
