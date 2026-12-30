import { useEffect, useRef } from "react";
import { layers, makeStage } from "@bw-mons/west-coast-viewer";
import s from "./menu.module.css";

type Props = {
  url: string;
  en: boolean;
  expanded: boolean;
  onToggle: () => void;
  onLoad: () => void;
  onFailure: () => void;
};
export default function WestCoast({
  url,
  en,
  expanded,
  onToggle,
  onLoad,
  onFailure,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Awaited<ReturnType<typeof makeStage>>>(undefined);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    flag: boolean;
    start: number;
    distance: number;
  } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    makeStage(host.current!, url, controller.signal)
      .then((result) => {
        if (controller.signal.aborted || !result) return;
        stage.current = result;
        onLoad();
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          console.error(err);
          onFailure();
        }
      });
    return () => {
      controller.abort();
      stage.current = undefined;
    };
  }, [url, onLoad, onFailure]);
  useEffect(() => {
    stage.current?.setOpen(expanded);
  }, [expanded]);
  return (
    <div
      ref={host}
      className={s.webStage}
      role="group"
      aria-label={
        en
          ? "West Coast. Drag to rotate."
          : "West Coast. Faites glisser pour tourner."
      }
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        drag.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          start: performance.now(),
          flag: !!(e.target as Element).closest("[data-flag]"),
          distance: 0,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const x = e.clientX - d.x,
          y = e.clientY - d.y;
        d.distance += Math.hypot(x, y);
        if (!d.flag || d.distance > 7) stage.current?.rotate(x, y);
        d.x = e.clientX;
        d.y = e.clientY;
      }}
      onPointerCancel={() => (drag.current = null)}
      onPointerUp={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        drag.current = null;
        if (
          d.flag &&
          d.distance + Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 7 &&
          performance.now() - d.start < 650
        )
          onToggle();
      }}
    >
      <div data-shade="" className={s.shade} />
      <div data-flag="" aria-hidden="true" className={s.flag} />
      <div aria-hidden={!expanded}>
        {layers.map(([y, fr, eng]) => (
          <span key={y} data-label="" className={s.callout}>
            <span>{en ? eng : fr}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
