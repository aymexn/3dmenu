import { useRef, useState } from "react";
import {
  drinks,
  extras,
  lineFor,
  money,
  sauces,
  sides,
  type Choice,
  type Line,
  type Counts,
} from "./order";
import { Thumbnail } from "./Thumbnail";
import s from "./menu.module.css";

type Props = {
  base: Choice;
  editing?: Line;
  cart: Counts;
  onSave: (key: string, qty: number) => void;
};

export function Composer({ base, editing, cart, onSave }: Props) {
  const saved = editing?.recipe;
  const [menu, setMenu] = useState(!saved || !!saved.side);
  const [side, setSide] = useState(saved?.side ?? sides[0]!);
  const [drink, setDrink] = useState(
    saved?.drink ?? drinks.find((c) => c.item.id === "pepsi-33-cl")!,
  );
  const [sauce, setSauce] = useState(saved?.sauce);
  const [added, setAdded] = useState(saved?.extras ?? []);
  const [qty, setQty] = useState(editing ? cart[editing.key]! : 1);
  const drinkButton = useRef<HTMLButtonElement>(null);
  const [list, setList] = useState(false);
  const [size, setSize] = useState(drink.size);
  const line = lineFor({
    base,
    side: menu ? side : undefined,
    drink: menu ? drink : undefined,
    sauce,
    extras: added,
  });
  const max = 99 - (editing?.key === line.key ? 0 : (cart[line.key] ?? 0));
  const tooMany = qty > max;

  function tile(
    option: Choice,
    selected: boolean,
    choose: () => void,
    cost = true,
  ) {
    return (
      <button
        key={option.key}
        type="button"
        className={s.option}
        aria-pressed={selected}
        aria-label={option.label}
        onClick={choose}
      >
        <Thumbnail item={option.item} />
        <span>
          {option.item.name
            .replace(/^Dips (Sauce )?/, "")
            .replace(/^./, (c) => c.toUpperCase())}
          {option.item.size &&
            option.item.category !== "Boissons" &&
            " " + option.size}
        </span>
        <small>
          {cost ? "+ " : ""}
          {money(option.cents)}
        </small>
      </button>
    );
  }

  return (
    <>
      <div className={s.configure}>
        <div className={s.heroLine}>
          <div className={s.thumb}>
            <Thumbnail item={base.item} />
          </div>
          <div>
            <strong>{base.item.name}</strong>
            <small>Prix indicatifs · à confirmer en caisse</small>
          </div>
        </div>
        <div className={s.formats} role="group" aria-label="Formule">
          <button
            aria-pressed={!menu}
            onClick={() => {
              setMenu(false);
              setList(false);
            }}
          >
            Burger seul<small>{money(base.cents)}</small>
          </button>
          <button aria-pressed={menu} onClick={() => setMenu(true)}>
            Menu<small>{money(base.cents + side.cents + drink.cents)}</small>
          </button>
        </div>
        {menu && (
          <>
            <h3>Accompagnement</h3>
            <div className={s.pair}>
              {sides.map((o) => tile(o, side === o, () => setSide(o), false))}
            </div>
            <h3>Boisson</h3>
            <button
              ref={drinkButton}
              aria-expanded={list}
              className={s.drinkChoice}
              onClick={() => {
                setList(!list);
                setSize(drink.size);
                if (!list)
                  requestAnimationFrame(() =>
                    drinkButton.current?.scrollIntoView({ block: "start" }),
                  );
              }}
            >
              <Thumbnail item={drink.item} />
              <span>
                {drink.label}
                <small>{money(drink.cents)}</small>
              </span>
              <b>{list ? "Réduire" : "Changer"}</b>
            </button>
            {list && (
              <div className={s.beverages}>
                <div
                  className={s.formats}
                  role="group"
                  aria-label="Taille de la boisson"
                >
                  {["33 cl", "50 cl"].map((format) => (
                    <button
                      key={format}
                      aria-pressed={size === format}
                      onClick={() => setSize(format)}
                    >
                      {format}
                    </button>
                  ))}
                </div>
                <div className={s.choiceGrid}>
                  {drinks
                    .filter((c) => c.size === size)
                    .map((o) =>
                      tile(
                        o,
                        o === drink,
                        () => {
                          setDrink(o);
                          setList(false);
                          drinkButton.current?.focus();
                          drinkButton.current?.scrollIntoView({
                            block: "center",
                          });
                        },
                        false,
                      ),
                    )}
                </div>
              </div>
            )}
          </>
        )}
        <h3>
          Sauce à part <small>au choix</small>
        </h3>
        <div className={s.choiceGrid}>
          <button
            className={s.option}
            aria-label="Sans sauce"
            aria-pressed={!sauce}
            onClick={() => setSauce(undefined)}
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M6 6l12 12" />
            </svg>
            <span>Sans sauce</span>
            <small>0,00 €</small>
          </button>
          {sauces.map((o) => tile(o, o === sauce, () => setSauce(o)))}
        </div>
        <h3>
          Suppléments <small>facultatifs</small>
        </h3>
        <div className={s.pair}>
          {extras.map((o) =>
            tile(o, added.includes(o), () =>
              setAdded(
                added.includes(o)
                  ? added.filter((v) => v !== o)
                  : [...added, o],
              ),
            ),
          )}
        </div>
        <p className={s.disclaimer}>
          Estimation au prix des articles à la carte, sans remise de formule.
          Disponibilité et tarif final en caisse.
        </p>
      </div>
      <div className={s.composeFoot}>
        {tooMany && (
          <span role="alert">Maximum 99 exemplaires par sélection.</span>
        )}
        <div className={s.stepper} role="group" aria-label="Quantité">
          <button
            disabled={qty <= 1}
            onClick={() => setQty(qty - 1)}
            aria-label="Diminuer la quantité"
          >
            −
          </button>
          <strong>{qty}</strong>
          <button
            disabled={qty >= max}
            onClick={() => setQty(qty + 1)}
            aria-label="Augmenter la quantité"
          >
            +
          </button>
        </div>
        <button
          className={s.submitMeal}
          disabled={tooMany}
          onClick={() => onSave(line.key, qty)}
        >
          {editing ? "Enregistrer" : "Ajouter au panier"}
          <span aria-live="polite">
            Total indicatif · {money(line.cents * qty)}
          </span>
        </button>
      </div>
    </>
  );
}
