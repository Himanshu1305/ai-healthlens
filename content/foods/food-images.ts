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
  // CONTENT_NIGHT Task 6 — the 30 remaining food pages that shipped without an
  // image. Each sourced from the Commons search API and filtered to a commercial-use
  // licence (CC BY / CC BY-SA / CC0 / Public domain) read from `extmetadata`; src is
  // the file's canonical upload URL, sourceUrl its Commons File page. Alt text
  // describes what the photo actually shows.
  apple: {
    src: "https://upload.wikimedia.org/wikipedia/commons/1/15/Red_Apple.jpg",
    alt: "A fresh red apple",
    credit: "Abhijit Tembhekar from Mumbai, India (Wikimedia Commons)",
    licenceName: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Red_Apple.jpg",
  },
  avocado: {
    src: "https://upload.wikimedia.org/wikipedia/commons/2/26/Persea_americana_fruits.JPG",
    alt: "A ripe avocado cut in half showing the stone",
    credit: "B.navez (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Persea_americana_fruits.JPG",
  },
  barley: {
    src: "https://upload.wikimedia.org/wikipedia/commons/6/65/Barley_Seeds.jpg",
    alt: "A pile of hulled barley grains",
    credit: "Sanjay Acharya (Wikimedia Commons)",
    licenceName: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Barley_Seeds.jpg",
  },
  broccoli: {
    src: "https://upload.wikimedia.org/wikipedia/commons/9/93/Romanesco_Broccoli.jpg",
    alt: "A head of green Romanesco broccoli",
    credit: "Donovan Govan. (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Romanesco_Broccoli.jpg",
  },
  cauliflower: {
    src: "https://upload.wikimedia.org/wikipedia/commons/0/08/Bloemkool.jpg",
    alt: "A whole white cauliflower head",
    credit: "Rasbak (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Bloemkool.jpg",
  },
  chana: {
    src: "https://upload.wikimedia.org/wikipedia/commons/7/70/Cicer_arietinum_HabitusFruits_BotGardBln0906a.jpg",
    alt: "A chickpea (chana) plant with developing pods",
    credit: "Wikimedia Commons contributor (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cicer_arietinum_HabitusFruits_BotGardBln0906a.jpg",
  },
  coconut: {
    src: "https://upload.wikimedia.org/wikipedia/commons/3/34/Cocos_nucifera_001.jpg",
    alt: "A coconut split open showing the white flesh",
    credit: "H. Zell (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cocos_nucifera_001.jpg",
  },
  cucumber: {
    src: "https://upload.wikimedia.org/wikipedia/commons/c/c5/Photo_of_Cucumber_2.jpg",
    alt: "A fresh whole cucumber and slices",
    credit: "Pascal Kings (Wikimedia Commons)",
    licenceName: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Photo_of_Cucumber_2.jpg",
  },
  curd: {
    src: "https://upload.wikimedia.org/wikipedia/commons/d/d4/Curd_in_steel_bowl.jpg",
    alt: "A bowl of plain curd (dahi)",
    credit: "Netha Hussain (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Curd_in_steel_bowl.jpg",
  },
  flaxseed: {
    src: "https://upload.wikimedia.org/wikipedia/commons/1/15/Flax_seeds.jpg",
    alt: "A pile of brown flax seeds",
    credit: "Bdevel ( talk · contribs ) (Wikimedia Commons)",
    licenceName: "CC BY-SA 2.5",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.5",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Flax_seeds.jpg",
  },
  garlic: {
    src: "https://upload.wikimedia.org/wikipedia/commons/d/d0/Peeled_garlic.JPG",
    alt: "Peeled garlic cloves",
    credit: "BrokenSphere (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Peeled_garlic.JPG",
  },
  grapes: {
    src: "https://upload.wikimedia.org/wikipedia/commons/d/da/GreenGrapes.jpg",
    alt: "A bunch of fresh green grapes",
    credit: "Renee Comet (photographer) (Wikimedia Commons)",
    licenceName: "Public domain",
    licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:GreenGrapes.jpg",
  },
  kiwi: {
    src: "https://upload.wikimedia.org/wikipedia/commons/f/fe/Macro_image_of_cross-section_of_a_kiwifruit.png",
    alt: "A kiwifruit cut in half showing the green flesh",
    credit: "Keledjian Alexandre (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Macro_image_of_cross-section_of_a_kiwifruit.png",
  },
  lemon: {
    src: "https://upload.wikimedia.org/wikipedia/commons/e/e4/Lemon.jpg",
    alt: "A fresh yellow lemon",
    credit: "André Karwath aka Aka (Wikimedia Commons)",
    licenceName: "CC BY-SA 2.5",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.5",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Lemon.jpg",
  },
  milk: {
    src: "https://upload.wikimedia.org/wikipedia/commons/0/0e/Milk_glass.jpg",
    alt: "A glass of milk",
    credit: "Stefan Kühn (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Milk_glass.jpg",
  },
  mushroom: {
    src: "https://upload.wikimedia.org/wikipedia/commons/f/ff/Champignons_Agaricus.jpg",
    alt: "Fresh white button mushrooms",
    credit: "Darkone ( talk · contribs ) (Wikimedia Commons)",
    licenceName: "CC BY-SA 2.5",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.5",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Champignons_Agaricus.jpg",
  },
  oats: {
    src: "https://upload.wikimedia.org/wikipedia/commons/9/97/Rolled_oats.jpg",
    alt: "A bowl of rolled oat flakes",
    credit: "en:user:Hankwang (Wikimedia Commons)",
    licenceName: "Public domain",
    licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Rolled_oats.jpg",
  },
  onion: {
    src: "https://upload.wikimedia.org/wikipedia/commons/0/0b/Whole_onion.jpg",
    alt: "A whole onion",
    credit: "darwin Bell (Wikimedia Commons)",
    licenceName: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Whole_onion.jpg",
  },
  orange: {
    src: "https://upload.wikimedia.org/wikipedia/commons/4/43/Ambersweet_oranges.jpg",
    alt: "Fresh whole oranges",
    credit: "Wikimedia Commons contributor (Wikimedia Commons)",
    licenceName: "Public domain",
    licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Ambersweet_oranges.jpg",
  },
  paneer: {
    src: "https://upload.wikimedia.org/wikipedia/commons/a/ac/Cottage_cheese_in_spinach_gravy%28palak_paneer%29.jpg",
    alt: "Paneer cubes in spinach gravy (palak paneer)",
    credit: "Radhikamprabhu82 (Wikimedia Commons)",
    licenceName: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cottage_cheese_in_spinach_gravy(palak_paneer).jpg",
  },
  papaya: {
    src: "https://upload.wikimedia.org/wikipedia/commons/3/37/Carica_papaya_14_7_2012.jpg",
    alt: "A papaya cut in half showing its seeds",
    credit: "Joydeep (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Carica_papaya_14_7_2012.jpg",
  },
  pear: {
    src: "https://upload.wikimedia.org/wikipedia/commons/c/cf/Pears.jpg",
    alt: "Fresh whole pears",
    credit: "Keith Weller (Wikimedia Commons)",
    licenceName: "Public domain",
    licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Pears.jpg",
  },
  pineapple: {
    src: "https://upload.wikimedia.org/wikipedia/commons/5/52/Fresh_Pineapples.jpg",
    alt: "Fresh whole pineapples",
    credit: "Salma kyari (Wikimedia Commons)",
    licenceName: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Fresh_Pineapples.jpg",
  },
  pumpkin: {
    src: "https://upload.wikimedia.org/wikipedia/commons/7/7c/Seminole_pumpkin_cut_in_half.jpg",
    alt: "A whole pumpkin cut to show the orange flesh",
    credit: "A Thinking Stomach (Wikimedia Commons)",
    licenceName: "CC BY 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Seminole_pumpkin_cut_in_half.jpg",
  },
  "pumpkin-seeds": {
    src: "https://upload.wikimedia.org/wikipedia/commons/4/4f/Pumpkin_Seeds_macro_1.jpg",
    alt: "A close-up of green pumpkin seeds (pepitas)",
    credit: "Daniel Schwen (Wikimedia Commons)",
    licenceName: "CC BY 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Pumpkin_Seeds_macro_1.jpg",
  },
  rajma: {
    src: "https://upload.wikimedia.org/wikipedia/commons/8/8b/Kidney_beans.jpg",
    alt: "Dried red kidney beans (rajma)",
    credit: "Sanjay Acharya (Wikimedia Commons)",
    licenceName: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Kidney_beans.jpg",
  },
  soybean: {
    src: "https://upload.wikimedia.org/wikipedia/commons/8/82/Soybean.USDA.jpg",
    alt: "Dried yellow soybeans",
    credit: "Wikimedia Commons contributor (Wikimedia Commons)",
    licenceName: "Public domain",
    licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Soybean.USDA.jpg",
  },
  "sweet-potato": {
    src: "https://upload.wikimedia.org/wikipedia/commons/3/3d/Ipomoea_batatasL_ja01.jpg",
    alt: "A sweet potato tuber",
    credit: "miya ( talk ) (Wikimedia Commons)",
    licenceName: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Ipomoea_batatasL_ja01.jpg",
  },
  walnuts: {
    src: "https://upload.wikimedia.org/wikipedia/commons/6/61/Walnuts_no_shell.jpg",
    alt: "Shelled walnut halves",
    credit: "Miansari66 (Wikimedia Commons)",
    licenceName: "Public domain",
    licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Walnuts_no_shell.jpg",
  },
  watermelon: {
    src: "https://upload.wikimedia.org/wikipedia/commons/7/75/Red_watermelon_%28Citrullus_lanatus_var._lanatus%29_in_Thailand.jpg",
    alt: "A slice of red watermelon",
    credit: "Susan Slater (Wikimedia Commons)",
    licenceName: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Red_watermelon_(Citrullus_lanatus_var._lanatus)_in_Thailand.jpg",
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
