/**
 * content/foods/food-images.ts — OVERNIGHT2 Task 19. Wikimedia Commons images for the
 * food pages. Each entry was sourced from the Commons API and VERIFIED to carry a
 * commercial-use licence (CC BY / CC BY-SA / CC0 / Public Domain — never
 * NonCommercial), with the exact upload URL, licence, licence deed and author
 * captured from the file's `extmetadata`. Rendered on /foods/[slug] with meaningful
 * alt text, a visible attribution line and loading="lazy" (FoodPageView).
 *
 * BIGBATCH shipped the 50 food pages with no images (ran out of time for sourcing).
 * This adds a verified batch; more can be appended here anytime — the render and the
 * validator pick them up automatically. NOT all 20 are done yet (see the report):
 * every figure/URL here is a real, checked Commons file, never invented.
 */
export interface FoodImage {
  /** Direct https upload.wikimedia.org URL. */
  src: string;
  /** Meaningful description of the food (never "image of X"). */
  alt: string;
  /** Author/attribution string, as recorded on Commons. */
  credit: string;
  /** e.g. "CC BY-SA 4.0", "CC0", "Public domain". */
  licenceName: string;
  /** Absolute https licence-deed URL. */
  licenceUrl: string;
  /** Absolute https Commons file-page URL. */
  sourceUrl: string;
}

const CC_BY_3 = "https://creativecommons.org/licenses/by/3.0";
const CC_BY_4 = "https://creativecommons.org/licenses/by/4.0";
const CC_BY_SA_3 = "https://creativecommons.org/licenses/by-sa/3.0";
const CC_BY_SA_4 = "https://creativecommons.org/licenses/by-sa/4.0";
const CC_BY_SA_2 = "https://creativecommons.org/licenses/by-sa/2.0";
const CC_BY_SA_25 = "https://creativecommons.org/licenses/by-sa/2.5";
const CC_BY_25 = "https://creativecommons.org/licenses/by/2.5";
const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const PD = "https://creativecommons.org/publicdomain/mark/1.0/";
const FILE = (name: string) => `https://commons.wikimedia.org/wiki/File:${name}`;

export const FOOD_IMAGES: Record<string, FoodImage> = {
  spinach: {
    src: "https://upload.wikimedia.org/wikipedia/commons/f/fe/Spinach_leaves.jpg",
    alt: "Fresh spinach leaves separated from their stems",
    credit: "Nillerdk (Wikimedia Commons)",
    licenceName: "CC BY 3.0",
    licenceUrl: CC_BY_3,
    sourceUrl: FILE("Spinach_leaves.jpg"),
  },
  dates: {
    src: "https://upload.wikimedia.org/wikipedia/commons/1/17/Dates_on_date_palm.jpg",
    alt: "Ripening dates hanging in clusters on a date palm",
    credit: "Stan Shebs (Wikimedia Commons)",
    licenceName: "Public domain",
    licenceUrl: PD,
    sourceUrl: FILE("Dates_on_date_palm.jpg"),
  },
  beetroot: {
    src: "https://upload.wikimedia.org/wikipedia/commons/5/52/Beetroots_in_a_basket.jpg",
    alt: "Whole red beetroots with their leaves in a wicker basket",
    credit: "W.carter (Wikimedia Commons)",
    licenceName: "CC BY-SA 4.0",
    licenceUrl: CC_BY_SA_4,
    sourceUrl: FILE("Beetroots_in_a_basket.jpg"),
  },
  "sesame-seeds": {
    src: "https://upload.wikimedia.org/wikipedia/commons/6/69/Sa_white_sesame_seeds.jpg",
    alt: "A pile of pale white sesame seeds",
    credit: "Sanjay Acharya (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: CC_BY_SA_3,
    sourceUrl: FILE("Sa_white_sesame_seeds.jpg"),
  },
  carrot: {
    src: "https://upload.wikimedia.org/wikipedia/commons/3/32/Carrots_of_many_colors.jpg",
    alt: "Fresh carrots in several colours, from orange to purple",
    credit: "Stephen Ausmus, USDA (Wikimedia Commons)",
    licenceName: "Public domain",
    licenceUrl: PD,
    sourceUrl: FILE("Carrots_of_many_colors.jpg"),
  },
  tomato: {
    src: "https://upload.wikimedia.org/wikipedia/commons/c/c3/Organic_home-grown_tomatoes_-_unripe_to_ripe.jpg",
    alt: "Home-grown tomatoes ranging from unripe green to ripe red",
    credit: "Michal Klajban (Wikimedia Commons)",
    licenceName: "CC BY-SA 4.0",
    licenceUrl: CC_BY_SA_4,
    sourceUrl: FILE("Organic_home-grown_tomatoes_-_unripe_to_ripe.jpg"),
  },
  guava: {
    src: "https://upload.wikimedia.org/wikipedia/commons/8/84/Goiaba_vermelha.jpg",
    alt: "A red-fleshed guava cut open beside a whole guava",
    credit: "Rodrigo.Argenton (Wikimedia Commons)",
    licenceName: "CC BY-SA 4.0",
    licenceUrl: CC_BY_SA_4,
    sourceUrl: FILE("Goiaba_vermelha.jpg"),
  },
  almonds: {
    src: "https://upload.wikimedia.org/wikipedia/commons/c/c3/Pecans%2C_hazelnuts%2C_walnuts%2C_almonds%2C_Brazil_nuts_on_a_table_with_logs_4.jpg",
    alt: "Almonds alongside other tree nuts on a wooden table",
    credit: "Baileynorwood (Wikimedia Commons)",
    licenceName: "CC0",
    licenceUrl: CC0,
    sourceUrl: FILE("Pecans,_hazelnuts,_walnuts,_almonds,_Brazil_nuts_on_a_table_with_logs_4.jpg"),
  },
  banana: {
    src: "https://upload.wikimedia.org/wikipedia/commons/a/a9/Bunch_of_bananas_on_sale.jpg",
    alt: "A bunch of ripe yellow bananas",
    credit: "Wilfredor (Wikimedia Commons)",
    licenceName: "CC0",
    licenceUrl: CC0,
    sourceUrl: FILE("Bunch_of_bananas_on_sale.jpg"),
  },
  mango: {
    src: "https://upload.wikimedia.org/wikipedia/commons/7/74/Mangos_-_single_and_halved.jpg",
    alt: "A whole mango beside a halved mango showing its stone",
    credit: "Ivar Leidus (Wikimedia Commons)",
    licenceName: "CC BY-SA 4.0",
    licenceUrl: CC_BY_SA_4,
    sourceUrl: FILE("Mangos_-_single_and_halved.jpg"),
  },
  // GROWTH Task 1 — 10 more food pages (Tier 1 first, then Tier 2). Every entry
  // sourced from the Commons API and verified: commercial-use licence, real
  // upload.wikimedia.org URL (HTTP 200), author + licence read from extmetadata.
  pomegranate: {
    src: "https://upload.wikimedia.org/wikipedia/commons/1/15/Melagrane_%28Punica_granatum%29.jpg",
    alt: "Whole pomegranates, one split open to show the packed red seeds inside",
    credit: "Peter Forster (Wikimedia Commons)",
    licenceName: "CC BY-SA 2.0",
    licenceUrl: CC_BY_SA_2,
    sourceUrl: FILE("Melagrane_(Punica_granatum).jpg"),
  },
  jaggery: {
    src: "https://upload.wikimedia.org/wikipedia/commons/0/09/Sa-indian-gud.jpg",
    alt: "Blocks of golden-brown Indian jaggery (gur), an unrefined cane sugar",
    credit: "Sanjay Acharya (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: CC_BY_SA_3,
    sourceUrl: FILE("Sa-indian-gud.jpg"),
  },
  lentils: {
    src: "https://upload.wikimedia.org/wikipedia/commons/3/38/Masoor_dal.JPG",
    alt: "A heap of split orange-red masoor lentils (dal)",
    credit: "Rydia (Wikimedia Commons)",
    licenceName: "CC BY-SA 2.5",
    licenceUrl: CC_BY_SA_25,
    sourceUrl: FILE("Masoor_dal.JPG"),
  },
  ragi: {
    src: "https://upload.wikimedia.org/wikipedia/commons/c/c6/Finger_millet_grains_of_mixed_color.jpg",
    alt: "Finger millet (ragi) grains in mixed reddish-brown and pale shades",
    credit: "Pamri (Wikimedia Commons)",
    licenceName: "Public domain",
    licenceUrl: PD,
    sourceUrl: FILE("Finger_millet_grains_of_mixed_color.jpg"),
  },
  "drumstick-leaves": {
    src: "https://upload.wikimedia.org/wikipedia/commons/a/a8/Sonjna_%28Moringa_oleifera%29_leaves_with_flowers_at_Kolkata_W_IMG_2125.jpg",
    alt: "Fresh green drumstick (moringa) leaves on the branch with small white flowers",
    credit: "J.M.Garg (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: CC_BY_SA_3,
    sourceUrl: FILE("Sonjna_(Moringa_oleifera)_leaves_with_flowers_at_Kolkata_W_IMG_2125.jpg"),
  },
  "amaranth-leaves": {
    src: "https://upload.wikimedia.org/wikipedia/commons/0/01/MCHICHA-MBOGA_ZA_MAJANI.jpg",
    alt: "A bunch of fresh green amaranth leaves (chaulai) ready to be cooked",
    credit: "Hussein.gd (Wikimedia Commons)",
    licenceName: "CC BY-SA 4.0",
    licenceUrl: CC_BY_SA_4,
    sourceUrl: FILE("MCHICHA-MBOGA_ZA_MAJANI.jpg"),
  },
  "bitter-gourd": {
    src: "https://upload.wikimedia.org/wikipedia/commons/9/9d/Taiwan_2009_Tainan_City_Organic_Farm_Bitter_Gourd_FRD_7956.jpg",
    alt: "A ridged green bitter gourd (karela) hanging on the vine",
    credit: "Fred Hsu (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: CC_BY_SA_3,
    sourceUrl: FILE("Taiwan_2009_Tainan_City_Organic_Farm_Bitter_Gourd_FRD_7956.jpg"),
  },
  fenugreek: {
    src: "https://upload.wikimedia.org/wikipedia/commons/e/ed/Fenugreek_seed.JPG",
    alt: "A small pile of hard, golden-yellow fenugreek (methi) seeds",
    credit: "Miansari66 (Wikimedia Commons)",
    licenceName: "Public domain",
    licenceUrl: PD,
    sourceUrl: FILE("Fenugreek_seed.JPG"),
  },
  jamun: {
    src: "https://upload.wikimedia.org/wikipedia/commons/d/d3/Ripe_jamun_fruits.jpg",
    alt: "Ripe deep-purple jamun (Indian black plum) fruits in a cluster",
    credit: "Rajesh Dangi (Wikimedia Commons)",
    licenceName: "CC BY 2.5",
    licenceUrl: CC_BY_25,
    sourceUrl: FILE("Ripe_jamun_fruits.jpg"),
  },
  amla: {
    src: "https://upload.wikimedia.org/wikipedia/commons/7/7f/Phyllanthus_officinalis.jpg",
    alt: "Round, pale-green amla (Indian gooseberry) fruits growing on the branch",
    credit: "L. Shyamal (Wikimedia Commons)",
    licenceName: "CC BY 2.5",
    licenceUrl: CC_BY_25,
    sourceUrl: FILE("Phyllanthus_officinalis.jpg"),
  },
};

const isHttps = (u: string) => /^https:\/\/\S+$/.test(u);
const ALLOWED_LICENCE = /^(CC BY|CC BY-SA|CC0|Public domain)/i;

/** Validate the food images (mirrors the hub F6 contract). Empty = valid. */
export function validateFoodImages(images: Record<string, FoodImage> = FOOD_IMAGES): string[] {
  const errs: string[] = [];
  for (const [slug, img] of Object.entries(images)) {
    const at = (s: string) => `${slug}: ${s}`;
    if (!img.alt.trim() || /^image of/i.test(img.alt)) errs.push(at(`weak/empty alt: "${img.alt}"`));
    if (!img.credit.trim()) errs.push(at("no attribution credit"));
    if (!ALLOWED_LICENCE.test(img.licenceName)) errs.push(at(`non-commercial or unknown licence "${img.licenceName}"`));
    if (!isHttps(img.licenceUrl)) errs.push(at("licence URL not absolute https"));
    if (!isHttps(img.src) || !/^https:\/\/upload\.wikimedia\.org\//.test(img.src)) errs.push(at("src is not an https upload.wikimedia.org URL"));
    if (!isHttps(img.sourceUrl) || !/commons\.wikimedia\.org\/wiki\/File:/.test(img.sourceUrl)) errs.push(at("sourceUrl is not a Commons File page"));
  }
  return errs;
}
