export type Burger = {
  name: string;
  category: "Signatures" | "Smash" | "Kiddie";
  file: string;
  model?: string;
  fr: string;
  en: string;
  // Thumbnail silhouette on a 210 × 210 viewBox of the original photo.
  outline: string;
};

export const burgers: Burger[] = [
  {
    name: "West Coast",
    category: "Signatures",
    file: "West-coast.webp",
    model: "west-coast-web",
    fr: "Steak Angus et double cheddar Wyke, oignons frits et caramélisés, iceberg, cornichons et sauce West Coast.",
    en: "Angus beef with double cheddar, fried and caramelised onions, iceberg lettuce, pickles and West Coast sauce.",
    outline:
      "M38 98 Q36 47 104 46 Q167 46 168 96 L165 101 174 117 168 123 177 133 171 142 Q175 166 106 166 Q36 166 40 136 L42 131 38 124 43 118Z",
  },
  {
    name: "Mountain",
    category: "Signatures",
    file: "burgers/mountain.webp",
    fr: "Rösti et raclette sur steak Angus, avec deux préparations d’oignons et une sauce au poivre.",
    en: "An Angus patty topped with a potato rösti, raclette, fried and caramelised onions and pepper sauce.",
    outline:
      "M39 88 Q40 40 102 38 Q161 40 166 89 L161 99 170 110 166 120 175 133 168 145 Q169 169 105 169 Q39 169 40 141 L45 132 38 125 43 117Z",
  },
  {
    name: "Crispy",
    category: "Signatures",
    file: "burgers/crispy.webp",
    fr: "Poulet pané, cheddar et iceberg, relevés d’oignons frits et de sauce burger.",
    en: "Crunchy chicken tenders with cheddar, iceberg lettuce, fried onions and burger sauce.",
    outline:
      "M40 95 Q41 46 105 45 Q166 46 171 96 L167 101 178 113 176 129 169 131 173 140 166 147 Q162 166 105 167 Q43 165 44 138 L39 129 33 120 42 108Z",
  },
  {
    name: "Mexico",
    category: "Signatures",
    file: "burgers/mexico.webp",
    fr: "Bacon, cheddar et sauce barbecue crémeuse sur un steak Angus, avec de la salade iceberg.",
    en: "An Angus patty layered with bacon, cheddar, iceberg lettuce and creamy barbecue sauce.",
    outline:
      "M42 101 Q44 51 108 49 Q169 50 171 105 L166 109 178 122 173 134 169 137 Q165 165 105 165 Q49 164 46 138 L39 133 47 123 40 116Z",
  },
  {
    name: "Original",
    category: "Signatures",
    file: "burgers/original.webp",
    fr: "Angus et cheddar avec tomate, iceberg, oignon blanc et cornichons. Ketchup et sauce blanche végane.",
    en: "Angus beef and cheddar with tomato, iceberg lettuce, white onion and pickles, finished with ketchup and vegan white sauce.",
    outline:
      "M40 101 Q43 54 106 52 Q169 56 172 105 L165 108 177 123 173 128 181 137 174 143 Q170 167 105 168 Q43 167 44 144 L38 140 42 132 36 122 46 114Z",
  },
  {
    name: "Black Brisket",
    category: "Signatures",
    file: "burgers/black-brisket.webp",
    fr: "Bœuf effiloché au cheddar poivré, avec iceberg, oignons confits et mayonnaise parfumée.",
    en: "Pulled beef brisket, peppered cheddar, caramelised onions, iceberg lettuce and seasoned mayonnaise.",
    outline:
      "M36 97 Q38 45 102 43 Q169 45 172 96 L169 101 179 119 175 128 187 138 180 147 174 147 Q171 174 104 172 Q33 172 34 145 L27 143 26 132 33 126Z",
  },
  {
    name: "Wavy",
    category: "Signatures",
    file: "burgers/wavy.webp",
    fr: "Saumon pané et sauce tartare avec tomate, oignon blanc et iceberg.",
    en: "Breaded salmon served with tartare sauce, tomato, white onion and iceberg lettuce.",
    outline:
      "M47 98 Q50 52 107 49 Q165 52 168 98 L161 104 168 110 174 131 171 142 175 148 166 151 Q163 176 106 177 Q44 175 45 151 L40 140 45 132 39 127 49 111Z",
  },
  {
    name: "Black Garden",
    category: "Signatures",
    file: "burgers/black-garden.webp",
    fr: "Galette végétale au cheddar, oignons confits, tomate, cornichons, iceberg et sauce blanche végane.",
    en: "A veggie patty with cheddar, caramelised onions, tomato, pickles, iceberg lettuce and vegan white sauce.",
    outline:
      "M42 94 Q43 39 107 37 Q171 40 172 95 L166 100 177 114 173 122 182 131 175 137 Q172 167 109 166 Q43 163 43 137 L39 118 46 108Z",
  },
  {
    name: "Big Smash",
    category: "Smash",
    file: "Big-smash.webp",
    model: "Big-smash",
    fr: "Trois steaks Angus smashés, deux tranches de cheddar, iceberg, oignon blanc, cornichons et sauce burger.",
    en: "Three smashed Angus patties with double cheddar, iceberg lettuce, white onion, pickles and burger sauce.",
    outline:
      "M55 83 Q58 55 108 53 Q156 54 163 82 L166 94 177 104 174 109 181 124 174 132 177 136 166 145 Q161 166 109 166 Q54 165 53 145 L40 135 45 128 38 124 43 109 55 96Z",
  },
  {
    name: "Smash West Coast",
    category: "Smash",
    file: "smash-west-coast.png",
    model: "smash-west-coast",
    fr: "Deux steaks Angus smashés, oignons confits, cheddar et sauce West Coast.",
    en: "Two smashed Angus patties topped with caramelised onions, cheddar and West Coast sauce.",
    outline:
      "M46 109 Q51 73 105 72 Q156 72 167 109 L173 115 168 121 179 128 173 132 186 140 174 146 169 143 Q164 166 107 165 Q47 164 41 139 L35 138 30 130 45 119Z",
  },
  {
    name: "Smash Original",
    category: "Smash",
    file: "burgers/smash-original.webp",
    fr: "Double smash Angus au cheddar, tomate, iceberg, cornichons et oignon blanc, avec ketchup et sauce blanche végane.",
    en: "Two smashed Angus patties with cheddar, tomato, iceberg lettuce, pickles, white onion, ketchup and vegan white sauce.",
    outline:
      "M44 107 Q48 59 105 58 Q165 60 167 106 L174 115 170 127 182 142 174 138 175 147 168 148 Q164 166 107 167 Q49 165 47 144 L33 139 42 129 38 119Z",
  },
  {
    name: "Smash Mountain",
    category: "Smash",
    file: "burgers/smash-mountain.webp",
    fr: "Raclette et sauce au poivre sur deux steaks Angus smashés, avec oignons frits et confits.",
    en: "Melted raclette and pepper sauce over two smashed Angus patties, with fried and caramelised onions.",
    outline:
      "M40 110 Q44 70 106 69 Q163 70 166 111 L181 122 193 135 173 149 161 172 149 169 Q107 181 58 167 L54 159 43 158 33 143 24 134 39 119Z",
  },
  {
    name: "Smash Crispy",
    category: "Smash",
    file: "burgers/smash-crispy.webp",
    fr: "Tenders de poulet, pickles d’oignon, cheddar, iceberg et sauce burger dans un pain smash.",
    en: "Chicken tenders in a smash bun with pickled onions, cheddar, iceberg lettuce and burger sauce.",
    outline:
      "M46 104 Q52 62 110 61 Q169 63 171 106 L168 110 191 119 178 130 166 133 Q161 164 107 162 Q51 161 49 138 L32 125 46 112Z",
  },
  {
    name: "Crispy Kiddie",
    category: "Kiddie",
    file: "burgers/crispy-kiddie.webp",
    fr: "Mini burger au poulet croustillant, avec cheddar, iceberg et sauce burger.",
    en: "A mini chicken burger with crispy tenders, cheddar, iceberg lettuce and burger sauce.",
    outline:
      "M60 99 Q63 72 105 70 Q149 71 149 104 L146 108 155 127 147 141 Q151 169 105 168 Q58 168 61 141 L64 132 59 124 64 109Z",
  },
  {
    name: "Original Kiddie",
    category: "Kiddie",
    file: "burgers/original-kiddie.webp",
    fr: "Petit pain, Angus, cheddar, tomate, cornichons et iceberg avec ketchup et sauce blanche végane.",
    en: "A mini Angus burger with cheddar, tomato, pickles, iceberg lettuce, ketchup and vegan white sauce.",
    outline:
      "M59 110 Q56 71 101 70 Q150 71 148 110 L144 118 147 132 143 142 Q151 170 102 170 Q56 167 61 144 L63 142 64 134 60 128 65 119Z",
  },
];
