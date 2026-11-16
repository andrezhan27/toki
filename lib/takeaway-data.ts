import { menuCategories, type MenuCategory, type MenuItem } from "./menu-data";

const menuCategoriesById = new Map(menuCategories.map((category) => [category.id, category]));
const menuItemsById = new Map(
  menuCategories.flatMap(({ items }) => items.map((item) => [item.id, item] as const)),
);

function takeawayCategory(
  id: string,
  entries: (string | MenuItem)[],
  labels: Pick<MenuCategory, "pt" | "en"> | undefined = menuCategoriesById.get(id),
): MenuCategory {
  if (!labels) throw new Error(`Missing takeaway category label for ${id}`);
  return {
    id,
    pt: labels.pt,
    en: labels.en,
    items: entries.map((entry) => {
      if (typeof entry !== "string") return entry;
      const item = menuItemsById.get(entry);
      if (!item) throw new Error(`Missing takeaway dish ${entry}`);
      return item;
    }),
  };
}

// String entries reuse the corresponding photo and labels from the dine-in menu.
// Object entries have photos supplied specifically for takeaway.
export const takeawayCategories = [
  takeawayCategory("combinados", [
    "sushi-to-sashimi-toki",
    "sushi-to-sashimi-pequeno",
    "sushi-to-sashimi-grande",
    "combinado-braseado",
    {
      id: "braseado-12-pecas",
      namePt: "Braseado (12 peças)",
      nameEn: "Seared sushi (12 pieces)",
      src: "/menu/takeaway/combinados/braseado-12-pecas.webp",
    },
    // Descriptive captions for the assortments with generic filenames.
    {
      id: "combinado-sushi-e-sashimi",
      namePt: "Combinado de Sushi e Sashimi",
      nameEn: "Sushi & sashimi assortment",
      src: "/menu/takeaway/combinados/combinado-sushi-e-sashimi.webp",
    },
    {
      id: "combinado-variado-de-sushi",
      namePt: "Combinado Variado de Sushi",
      nameEn: "Assorted sushi platter",
      src: "/menu/takeaway/combinados/combinado-variado-de-sushi.webp",
    },
    {
      id: "combinado-de-sushi-crocante",
      namePt: "Combinado de Sushi Crocante",
      nameEn: "Crispy sushi assortment",
      src: "/menu/takeaway/combinados/combinado-de-sushi-crocante.webp",
    },
    {
      id: "trio-de-sushi-crocante",
      namePt: "Trio de Sushi Crocante",
      nameEn: "Crispy sushi trio",
      src: "/menu/takeaway/combinados/trio-de-sushi-crocante.webp",
    },
    {
      id: "combinado-braseado-com-molho",
      namePt: "Combinado Braseado com Molho",
      nameEn: "Glazed seared sushi platter",
      src: "/menu/takeaway/combinados/combinado-braseado-com-molho.webp",
    },
    {
      id: "combinado-braseado-de-salmao",
      namePt: "Combinado Braseado de Salmão",
      nameEn: "Seared salmon sushi assortment",
      src: "/menu/takeaway/combinados/combinado-braseado-de-salmao.webp",
    },
  ]),
  takeawayCategory("sashimi", [
    {
      id: "sashimi-misto",
      namePt: "Sashimi Misto",
      nameEn: "Mixed sashimi",
      src: "/menu/takeaway/sashimi/sashimi-misto.webp",
    },
    {
      id: "sashimi-salmao",
      namePt: "Sashimi Salmão",
      nameEn: "Salmon sashimi",
      src: "/menu/takeaway/sashimi/sashimi-salmao.webp",
    },
    // The photograph shows the presentation but does not identify the fish.
    {
      id: "sashimi-em-flor",
      namePt: "Sashimi em Flor",
      nameEn: "Sashimi rose",
      src: "/menu/takeaway/sashimi/sashimi-em-flor.webp",
    },
  ]),
  takeawayCategory("nigiri", [
    "nigiri-salmao",
    "nigiri-atum",
    "nigiri-robalo",
    "nigiri-camarao",
    "nigiri-enguia",
    "nigiri-polvo",
    "nigiri-abacate",
    "nigiri-salmao-braseado",
    "nigiri-salmao-manga",
    "nigiri-salmao-mayo",
    "nigiri-rainbow",
    "nigiri-hotrainbow",
  ]),
  takeawayCategory("uramaki", [
    "urumaki-abacate",
    "urumaki-salmao-de-morango",
    "urumaki-amendoim-doce",
    {
      id: "uramaki-de-ananas",
      namePt: "Uramaki de Ananás",
      nameEn: "Pineapple uramaki",
      src: "/menu/takeaway/uramaki/uramaki-de-ananas.webp",
    },
    "uramaki-california",
    "uramaki-atum-picante",
    "uramaki-camarao-panado",
    "uramaki-ebiten-dragon",
    "uramaki-ebiten-mango",
    "uramaki-ebiten-onions",
    "uramaki-ebiten-sake-hot-kateifi",
    "uramaki-ebiten-sake-hot-mandorle",
    "uramaki-ebiten-sake-hot-rucola",
    "uramaki-extra-salmao",
    "uramaki-extra-salmao-lemon",
    "uramaki-salmao-extra-morango",
    "uramaki-sake-hot-braseado-iceberg",
    "uramaki-manga",
    "uramaki-ovo-cordoniz",
    "urahot",
  ]),
  takeawayCategory("hosomaki", [
    "hosomaki-salmao",
    "hosomaki-atum",
    "hosomaki-camarao",
    "hosomaki-abacate",
    "hosomaki-pepino",
    "hosomaki-salmao-frito",
    "hosomaki-atum-frito",
    "hosomaki-amendoa-frito",
    "hosomaki-manga-frito",
    "hosomaki-morango-frito",
  ]),
  takeawayCategory("futomaki", ["futomaki-salmao", "hot-frito-futomaki"], {
    pt: "Futomaki",
    en: "Futomaki",
  }),
  takeawayCategory("temaki", [
    "temaki-salmao",
    "temaki-atum",
    "temaki-camarao-tempura",
    "temaki-vegetariano",
    "temaki-fruta",
  ]),
  takeawayCategory("entradas-frias", ["salada-de-pepino"]),
  takeawayCategory("entradas-quentes", [
    "edamame",
    "gyoza-a-vapor",
    "gyoza-frito",
    "gyoza-de-camarao",
    "dim-sum",
    "gua-bao-frango",
    "gua-bao-pato",
    "gua-bao-tempura",
    "crepes",
    "crepes-de-camarao",
    "camarao-panado",
    "lula-panado",
    "gambas-a-guilho",
    "takoyaki",
    "pato-assado",
    "brocolos-salteados",
    "cogumelos-salteados",
    "hostias-de-camarao",
    "batata-frita",
    "pao-a-vapor",
    "pao-com-recheio-doce",
  ]),
  takeawayCategory("fritos", [
    {
      id: "ebi-fry",
      namePt: "Ebi Fry",
      nameEn: "Ebi fry",
      src: "/menu/takeaway/fritos/ebi-fry.webp",
    },
    "tonkatsu-frango",
    "pao-frito",
    "bola-de-sesamo",
  ]),
  takeawayCategory("sopas", ["sopa-de-miso", "sopa-picante"]),
  takeawayCategory("tataki", ["four-richly-seared-tuna-pieces", "6"], {
    pt: "Tataki",
    en: "Tataki",
  }),
  takeawayCategory("chapa-quente", ["espetada-de-camarao", "espetada-de-frango"]),
  takeawayCategory("gambas", [
    "camarao-na-chapa",
    "gambas-com-caril",
    "gambas-com-sal-e-pimenta",
    "gambas-picante",
    "lula-salteado",
  ], { pt: "Gambas e Lula", en: "Prawns & squid" }),
  takeawayCategory("frango", [
    "frango-salteado",
    "frango-agridoce",
    "frango-com-caril",
    "frango-picante",
  ]),
  takeawayCategory("vaca-e-porco", [
    "bife-salteado",
    "bife-crocante-picante",
    "carne-de-vaca-c-molho-de-ostra",
  ], { pt: "Carne de Vaca", en: "Beef" }),
  takeawayCategory("massa", [
    "massa-marisco",
    "massa-salteado-de-frango",
    "massa-salteado-vegetariano",
    "massa-thai-de-marisco",
    "massa-thai-de-vaca",
  ]),
  takeawayCategory("arroz", ["arroz-branco", "arroz-chau-chau", "arroz-chau-chau-de-caril"]),
];
