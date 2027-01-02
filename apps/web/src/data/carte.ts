import { burgers } from "./burgers";

export const filters = [
  "Tout",
  "Burgers",
  "Packs",
  "Sides",
  "Boissons",
  "Desserts",
  "Dips",
  "Kiddie",
] as const;
export type Filter = (typeof filters)[number];
export type Product = {
  id: string;
  name: string;
  fr: string;
  model?: string;
  outline?: string;
  size?: string;
  availability?: string;
};

function product(id: string, name: string, fr: string, size?: string): Product {
  return { id, name, fr, size };
}

function burger(id: string, label?: string): Product {
  const match = burgers.find(
    (item) => item.name.toLowerCase().replaceAll(" ", "-") === id,
  )!;
  return {
    id,
    name: match.name,
    fr: label ?? match.fr,
    model: match.model,
    outline: match.outline,
  };
}

function soft(id: string, name: string, sizes: number[] = [33, 50]) {
  return sizes.map((size) =>
    product(
      id + "-" + size + "-cl",
      name,
      size === 33 ? "Canette de 33 cl." : "Bouteille de 50 cl.",
      size + " cl",
    ),
  );
}
const both = "33 ou 50 cl";

export const sections: {
  title: string;
  filter: Exclude<Filter, "Tout">;
  products: Product[];
}[] = [
  {
    title: "Signatures",
    filter: "Burgers",
    products: [
      burger("west-coast"),
      burger("mountain"),
      burger("crispy"),
      burger("mexico"),
      burger("original"),
      burger("black-brisket"),
      burger("wavy"),
      burger("black-garden"),
    ],
  },
  {
    title: "Packs",
    filter: "Packs",
    products: [
      product(
        "box-black-girly",
        "Box Black Girly",
        "Burger Black Angus 130 g, cheddar Wyke, cornichons, iceberg et sauce Rich. Avec un dip Rich, des frites M et une boisson de 33 cl.",
      ),
      product(
        "box-black-baddie",
        "Box Black Baddie",
        "Burger aux tenders, cheddar Wyke, oignons frits, iceberg et sauce Curry Mango. Avec un dip Curry Mango, des frites M et une boisson de 33 cl.",
      ),
      product(
        "black-gmk-box",
        "Black GMK Box",
        "Burger Angus, cornichons, iceberg, cheddar Wyke et sauce burger. Avec des frites M et un Pepsi Cherry de 33 cl.",
      ),
      product(
        "black-baby-box",
        "Black Baby Box",
        "Trois mini burgers à découvrir ensemble. Mini Crispy, Mini West Coast et Mini Original.",
      ),
      product(
        "white-baby-box",
        "White Baby Box",
        "Mini Smash Crispy, Mini Mountain sans rösti et Mini Mexico réunis dans une box.",
      ),
    ],
  },
  {
    title: "Sides",
    filter: "Sides",
    products: [
      {
        ...product("frites", "Frites", "Portion moyenne de frites.", "M"),
        model: "frites-m",
      },
      product("tenders", "Tenders", "Aiguillettes de poulet panées."),
      product("mozza-sticks", "Mozza Sticks", "Bâtonnets de mozzarella panés."),
      product("patates-douces", "Patates douces", "Frites de patate douce."),
      product("nuggets", "Nuggets", "Bouchées de poulet panées."),
      product(
        "black-dynamites",
        "Black Dynamites",
        "Bouchées croustillantes à partager.",
      ),
      product(
        "tomato-croqs",
        "Tomato Croqs",
        "Bouchées à la tomate au cœur fondant.",
      ),
    ],
  },
  {
    title: "Smash",
    filter: "Burgers",
    products: [
      burger("big-smash"),
      burger("smash-west-coast"),
      burger("smash-original"),
      burger("smash-mountain"),
      burger("smash-crispy"),
    ],
  },
  {
    title: "Black & Marquise",
    filter: "Burgers",
    products: [
      product(
        "black-marquise-baguette",
        "Black & Marquise Baguette",
        "Baguette garnie de pastrami et de steak Angus, avec cheddar fumé Wyke, oignons caramélisés et sauce Creamy BBQ.",
      ),
      {
        ...product(
          "black-marquise-roll",
          "Black & Marquise Roll",
          "Deux steaks Angus smashés dans un roll avec roquette, mayonnaise aromatisée, cheddar poivré Wyke et oignons caramélisés.",
        ),
        availability:
          "Uniquement à Cagnes-sur-Mer, Châtelet, Montpellier Odysseum, Marseille Terrasse du Port et Bruxelles Anspach.",
      },
    ],
  },
  {
    title: "Kiddie",
    filter: "Kiddie",
    products: [burger("crispy-kiddie"), burger("original-kiddie")],
  },
  {
    title: "Dips",
    filter: "Dips",
    products: [
      product(
        "dips-bacon-frit",
        "Dips Bacon frit",
        "Éclats de bacon fumé et frit.",
      ),
      product(
        "dips-oignons-frits",
        "Dips Oignons frits",
        "Petits morceaux d’oignons croustillants.",
      ),
      product(
        "dips-creamy-bbq",
        "Dips Creamy BBQ",
        "Sauce barbecue crémeuse au goût fumé.",
      ),
      product(
        "dips-sauce-fromagere",
        "Dips Sauce fromagère",
        "Sauce crémeuse au fromage.",
      ),
      product(
        "dips-sauce-cheddar",
        "Dips Sauce cheddar",
        "Sauce au goût de cheddar.",
      ),
      product("dips-siracha-mayo", "Dips Siracha Mayo", "Mayonnaise piquante."),
    ],
  },
  {
    title: "Boissons",
    filter: "Boissons",
    products: [
      product(
        "limonade-pasteque",
        "Limonade pastèque",
        "Limonade fraîche à la pastèque.",
        both,
      ),
      product(
        "boisson-matcha",
        "Boisson Matcha",
        "Boisson fraîche au thé matcha.",
        both,
      ),
      product("boisson-ube", "Boisson Ube", "Boisson crémeuse à l’ube.", both),
      product(
        "greenway",
        "Greenway",
        "Limonade à la pomme, au kiwi et à la passion bleue.",
        both,
      ),
      product(
        "blue-lagoon",
        "Blue Lagoon",
        "Limonade à la mangue et à la passion bleue.",
        both,
      ),
      product(
        "mango-loco",
        "Mango Loco",
        "Limonade à la fraise et à la mangue.",
        both,
      ),
      product(
        "pink-paradise",
        "Pink Paradise",
        "Limonade à la fraise et au litchi.",
        both,
      ),
      product(
        "milkshake",
        "Milkshake",
        "À personnaliser avec un coulis, une garniture et de la chantilly.",
        both,
      ),
      ...soft("volvic-juicy-cerise", "Volvic Juicy Cerise", [50]),
      ...soft("volvic-juicy-tropical", "Volvic Juicy Tropical", [50]),
      ...soft("pepsi", "Pepsi"),
      ...soft("pepsi-zero-sucres", "Pepsi Zéro Sucres"),
      ...soft("pepsi-zero-sucres-mangue", "Pepsi Zéro Sucres Mangue", [33]),
      ...soft("pepsi-cherry", "Pepsi Cherry"),
      ...soft("lipton-ice-tea-peche", "Lipton Ice Tea Pêche"),
      ...soft(
        "lipton-ice-tea-pasteque-menthe",
        "Lipton Ice Tea Pastèque Menthe",
      ),
    ],
  },
  {
    title: "Desserts",
    filter: "Desserts",
    products: [
      product(
        "mini-beignets",
        "Mini beignets",
        "Mini beignets garnis de chocolat et de noisette.",
      ),
      product(
        "chuncky-brownie",
        "Chuncky Brownie",
        "Brownie nappé aux éclats croquants.",
      ),
      product(
        "cookie-matcha",
        "Cookie Matcha",
        "Cookie au matcha et au chocolat blanc.",
      ),
      product(
        "fluffy-cookies-chocolat-au-lait",
        "Fluffy Cookies chocolat au lait",
        "Cookie moelleux au chocolat au lait.",
      ),
      product(
        "fluffy-cookies-3-chocolats",
        "Fluffy Cookies 3 chocolats",
        "Cookie moelleux aux trois chocolats.",
      ),
      product(
        "fluffy-cookies-oreo-chocolat-blanc",
        "Fluffy Cookies Oreo & chocolat blanc",
        "Cookie moelleux aux biscuits Oreo et au chocolat blanc.",
      ),
      product("tiramisu-bueno", "Tiramisu Bueno", "Tiramisu façon Bueno."),
      product(
        "tiramisu-speculos",
        "Tiramisu Spéculos",
        "Tiramisu aux biscuits spéculos.",
      ),
    ],
  },
];

export const carte = sections.flatMap(({ products, title, filter }) =>
  products.map((product) => ({
    ...product,
    category: title,
    filter,
    file: "carte/" + product.id + ".webp",
  })),
);
