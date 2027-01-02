import { carte } from "@/data/carte";

export type Product = (typeof carte)[number];
export type Counts = Record<string, number>;
export const title = ({ name, size }: Pick<Product, "name" | "size">) =>
  [name, size].filter(Boolean).join(" ");
export const canCompose = (item: Product) =>
  item.category === "Signatures" || item.category === "Smash";

// Public starting prices, in cents, from 04-Carte-a-valider.csv. These are
// estimates, not the Mons POS tariff. No unverified bundle discount or upgrade.
const startingPrices: Record<string, number> = {
  "west-coast": 1190,
  mountain: 1290,
  crispy: 1190,
  mexico: 1190,
  original: 1190,
  "black-brisket": 1490,
  wavy: 1190,
  "black-garden": 1190,
  "big-smash": 1290,
  "smash-west-coast": 990,
  "smash-original": 990,
  "smash-mountain": 1090,
  "smash-crispy": 990,
  "crispy-kiddie": 750,
  "original-kiddie": 750,
  "box-black-girly": 1490,
  "box-black-baddie": 1490,
  "black-gmk-box": 1490,
  "black-baby-box": 1490,
  "white-baby-box": 1490,
  "black-marquise-baguette": 1490,
  "black-marquise-roll": 1190,
  frites: 290,
  "patates-douces": 390,
  tenders: 350,
  "mozza-sticks": 300,
  nuggets: 350,
  "black-dynamites": 690,
  "tomato-croqs": 300,
  "dips-bacon-frit": 380,
  "dips-oignons-frits": 380,
  "dips-creamy-bbq": 250,
  "dips-sauce-fromagere": 250,
  "dips-sauce-cheddar": 250,
  "dips-siracha-mayo": 250,
  "limonade-pasteque": 350,
  "boisson-matcha": 350,
  "boisson-ube": 350,
  greenway: 350,
  "blue-lagoon": 350,
  "mango-loco": 350,
  "pink-paradise": 350,
  milkshake: 540,
  "volvic-juicy-cerise-50-cl": 300,
  "volvic-juicy-tropical-50-cl": 300,
  "pepsi-33-cl": 200,
  "pepsi-50-cl": 200,
  "pepsi-zero-sucres-33-cl": 200,
  "pepsi-zero-sucres-50-cl": 300,
  "pepsi-zero-sucres-mangue-33-cl": 200,
  "pepsi-cherry-33-cl": 200,
  "pepsi-cherry-50-cl": 300,
  "lipton-ice-tea-peche-33-cl": 200,
  "lipton-ice-tea-peche-50-cl": 300,
  "lipton-ice-tea-pasteque-menthe-33-cl": 200,
  "lipton-ice-tea-pasteque-menthe-50-cl": 300,
  "mini-beignets": 300,
  "chuncky-brownie": 270,
  "cookie-matcha": 395,
  "fluffy-cookies-chocolat-au-lait": 395,
  "fluffy-cookies-3-chocolats": 395,
  "fluffy-cookies-oreo-chocolat-blanc": 395,
  "tiramisu-bueno": 395,
  "tiramisu-speculos": 395,
};
const euro = new Intl.NumberFormat("fr-BE", {
  style: "currency",
  currency: "EUR",
});
export const money = (cents: number) => euro.format(cents / 100);
export const choices = carte.flatMap((item) => {
  const cents = startingPrices[item.id];
  if (cents === undefined)
    throw new Error("Tarif indicatif manquant pour " + item.id);
  return (item.size === "33 ou 50 cl" ? ["33 cl", "50 cl"] : [item.size]).map(
    (size) => ({
      item,
      size,
      key: item.id + ":" + (size ?? ""),
      label: title({ ...item, size }),
      cents,
    }),
  );
});
export type Choice = (typeof choices)[number];
const byKey = new Map(choices.map((c) => [c.key, c]));
export const sides = choices.filter((c) =>
  ["frites", "patates-douces"].includes(c.item.id),
);
export const drinks = choices.filter(
  (c) => c.item.category === "Boissons" && c.item.id !== "milkshake",
);
export const extras = choices.filter((c) =>
  ["dips-oignons-frits", "dips-bacon-frit"].includes(c.item.id),
);
export const sauces = choices.filter(
  (c) => c.item.category === "Dips" && !extras.includes(c),
);
export type Recipe = {
  base: Choice;
  side?: Choice;
  drink?: Choice;
  sauce?: Choice;
  extras: Choice[];
};
export function lineFor(recipe: Recipe) {
  const { base, side, drink, sauce } = recipe;
  const orderedExtras = extras.filter((c) => recipe.extras.includes(c));
  const parts = [side, drink, sauce, ...orderedExtras].filter(
    (c): c is Choice => !!c,
  );
  // Preserve old panier keys for single items. Sorted extras merge identical meals.
  const key = [base, ...parts].map((c) => c.key).join("|");
  return {
    key,
    item: base.item,
    label: (side ? "Menu " : "") + base.label,
    parts,
    recipe,
    cents: parts.reduce((sum, c) => sum + c.cents, base.cents),
  };
}
export type Line = ReturnType<typeof lineFor>;
function parseLine(key: string) {
  const [first, ...rest] = key.split("|");
  const base = byKey.get(first!);
  if (
    !base ||
    base.item.availability ||
    (rest.length && !canCompose(base.item))
  )
    return;
  const parts = rest.map((k) => byKey.get(k));
  const find = (options: Choice[]) => options.find((c) => parts.includes(c));
  const side = find(sides),
    drink = find(drinks);
  if (!!side !== !!drink) return;
  const line = lineFor({
    base,
    side,
    drink,
    sauce: find(sauces),
    extras: extras.filter((c) => parts.includes(c)),
  });
  return line.key === key ? line : undefined;
}
export function cartLines(data: unknown) {
  if (!data || typeof data !== "object") return [];
  return Object.entries(data).flatMap(([key, qty]) => {
    const line = parseLine(key);
    return line && Number.isInteger(qty) && qty >= 1 && qty <= 99
      ? [{ ...line, qty: qty as number }]
      : [];
  });
}
