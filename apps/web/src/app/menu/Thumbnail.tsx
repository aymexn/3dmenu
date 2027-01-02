import { useId } from "react";
import type { Product as Item } from "./order";
import s from "./menu.module.css";

export function Thumbnail({ item }: { item: Item }) {
  const id = useId();
  const src = "/media/carte/mini/" + item.id + ".webp";
  if (!item.outline)
    return (
      <img
        alt=""
        src={src}
        loading="lazy"
        decoding="async"
        className={s.mini}
      />
    );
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
        href={src}
        width="210"
        height="210"
        clipPath={"url(#" + id + ")"}
      />
    </svg>
  );
}
