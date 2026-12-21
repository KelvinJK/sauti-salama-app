import type { ContentReview } from "./content";

// Child feeding guidance for Tanzanian households: WHO 2023 complementary feeding guideline
// (infants and young children 6–23 months) and TFNC household practice. Draft until clinically
// reviewed and validated by TFNC: every screen that uses it shows ReviewNotice.

export type Copy = { en: string; sw: string };

export const nutritionReview: ContentReview = {
  review_status: "draft",
  source_citation:
    "WHO 2023 Complementary Feeding Guideline; TFNC / Tanzania Food Composition Tables (pending TFNC validation)",
};

export type AgeBand = "0-6m" | "6-8m" | "9-11m" | "12-23m" | "2-5y";
export type BudgetTier = "low" | "moderate" | "flexible";
export type Region = "dar_coastal" | "lake" | "northern" | "southern" | "central";
export type BreastfeedingStatus = "exclusive" | "partial" | "none";
export type Allergen = "peanut" | "sesame" | "fish" | "egg" | "milk" | "soy" | "wheat";
export type Slot = "morning" | "mid_morning" | "lunch" | "afternoon" | "dinner";
export type SlotUse = "meal" | "snack" | "breastfeed";

export const budgetTiers: BudgetTier[] = ["low", "moderate", "flexible"];
export const regions: Region[] = ["dar_coastal", "lake", "northern", "southern", "central"];
export const allergens: Allergen[] = ["peanut", "sesame", "fish", "egg", "milk", "soy", "wheat"];
export const slots: Slot[] = ["morning", "mid_morning", "lunch", "afternoon", "dinner"];

export const regionCopy: Record<Region, Copy> = {
  dar_coastal: { en: "Dar es Salaam & coast", sw: "Dar es Salaam na pwani" },
  lake: { en: "Lake zone", sw: "Kanda ya Ziwa" },
  northern: { en: "Northern zone", sw: "Kanda ya Kaskazini" },
  southern: { en: "Southern zone", sw: "Kanda ya Kusini" },
  central: { en: "Central zone", sw: "Kanda ya Kati" },
};
export const budgetCopy: Record<BudgetTier, Copy> = {
  low: { en: "Low budget", sw: "Bajeti ndogo" },
  moderate: { en: "Moderate budget", sw: "Bajeti ya kati" },
  flexible: { en: "Flexible budget", sw: "Bajeti inayobadilika" },
};
export const allergenCopy: Record<Allergen, Copy> = {
  peanut: { en: "Groundnuts (peanuts)", sw: "Karanga" },
  sesame: { en: "Sesame", sw: "Ufuta" },
  fish: { en: "Fish (incl. dagaa)", sw: "Samaki (pamoja na dagaa)" },
  egg: { en: "Egg", sw: "Yai" },
  milk: { en: "Milk", sw: "Maziwa" },
  soy: { en: "Soya", sw: "Soya" },
  wheat: { en: "Wheat", sw: "Ngano" },
};
export const slotCopy: Record<Slot, Copy> = {
  morning: { en: "Morning", sw: "Asubuhi" },
  mid_morning: { en: "Mid-morning", sw: "Saa nne" },
  lunch: { en: "Lunch", sw: "Mchana" },
  afternoon: { en: "Afternoon", sw: "Alasiri" },
  dinner: { en: "Dinner", sw: "Usiku" },
};
export const dayCopy: Copy[] = [
  { en: "Monday", sw: "Jumatatu" },
  { en: "Tuesday", sw: "Jumanne" },
  { en: "Wednesday", sw: "Jumatano" },
  { en: "Thursday", sw: "Alhamisi" },
  { en: "Friday", sw: "Ijumaa" },
  { en: "Saturday", sw: "Jumamosi" },
  { en: "Sunday", sw: "Jumapili" },
];

export type BandRule = {
  band: AgeBand;
  label: Copy;
  minMonths: number;
  /** What happens in each slot of the day. */
  slots: Record<Slot, SlotUse>;
  frequency: Copy;
  portion: Copy;
  texture: Copy;
};

export const bandRules: Record<AgeBand, BandRule> = {
  "0-6m": {
    band: "0-6m",
    label: { en: "Under 6 months", sw: "Chini ya miezi 6" },
    minMonths: 0,
    slots: {
      morning: "breastfeed",
      mid_morning: "breastfeed",
      lunch: "breastfeed",
      afternoon: "breastfeed",
      dinner: "breastfeed",
    },
    frequency: {
      en: "Breast milk only, on demand, day and night (usually 8–12 times a day).",
      sw: "Maziwa ya mama pekee, kila mtoto anapohitaji, mchana na usiku (kwa kawaida mara 8–12 kwa siku).",
    },
    portion: {
      en: "No water, other drinks or foods are needed, even in hot weather.",
      sw: "Hahitaji maji, vinywaji vingine wala chakula, hata wakati wa joto.",
    },
    texture: { en: "No solid foods until 6 months.", sw: "Hakuna chakula kigumu mpaka miezi 6." },
  },
  "6-8m": {
    band: "6-8m",
    label: { en: "6–8 months", sw: "Miezi 6–8" },
    minMonths: 6,
    slots: {
      morning: "meal",
      mid_morning: "breastfeed",
      lunch: "meal",
      afternoon: "breastfeed",
      dinner: "meal",
    },
    frequency: {
      en: "2–3 meals a day, building up to 3 by 8 months, plus breastfeeding on demand.",
      sw: "Milo 2–3 kwa siku, ikifika 3 kufikia miezi 8, pamoja na kunyonyesha kila anapohitaji.",
    },
    portion: {
      en: "Start with 2–3 tablespoons per meal and increase to ½ cup (125 ml).",
      sw: "Anza na vijiko vikubwa 2–3 kwa mlo, ongeza hadi nusu kikombe (ml 125).",
    },
    texture: {
      en: "Thick and smooth: mashed or pureed, thick enough to stay on a spoon.",
      sw: "Nzito na laini: iliyopondwa au kusagwa, nzito kiasi cha kukaa kwenye kijiko.",
    },
  },
  "9-11m": {
    band: "9-11m",
    label: { en: "9–11 months", sw: "Miezi 9–11" },
    minMonths: 9,
    slots: {
      morning: "meal",
      mid_morning: "snack",
      lunch: "meal",
      afternoon: "snack",
      dinner: "meal",
    },
    frequency: {
      en: "3 meals and 1–2 snacks a day, plus breastfeeding.",
      sw: "Milo 3 na vitafunio 1–2 kwa siku, pamoja na kunyonyesha.",
    },
    portion: { en: "½ cup (125 ml) per meal.", sw: "Nusu kikombe (ml 125) kwa mlo." },
    texture: {
      en: "Finely chopped or mashed, plus soft finger foods the baby can hold.",
      sw: "Iliyokatwa vipande vidogo sana au kupondwa, pamoja na vyakula laini vya kushika kwa vidole.",
    },
  },
  "12-23m": {
    band: "12-23m",
    label: { en: "12–23 months", sw: "Miezi 12–23" },
    minMonths: 12,
    slots: {
      morning: "meal",
      mid_morning: "snack",
      lunch: "meal",
      afternoon: "snack",
      dinner: "meal",
    },
    frequency: {
      en: "3–4 meals and 1–2 snacks a day, plus breastfeeding.",
      sw: "Milo 3–4 na vitafunio 1–2 kwa siku, pamoja na kunyonyesha.",
    },
    portion: {
      en: "¾ to 1 cup (250 ml) per meal.",
      sw: "Robo tatu hadi kikombe kimoja (ml 250) kwa mlo.",
    },
    texture: {
      en: "Family foods from the family pot, chopped or mashed as needed. Take the child’s portion out before adding salt or chilli.",
      sw: "Chakula cha familia kutoka sufuria ya familia, kilichokatwa au kupondwa inavyohitajika. Toa sehemu ya mtoto kabla ya kuongeza chumvi au pilipili.",
    },
  },
  "2-5y": {
    band: "2-5y",
    label: { en: "2–5 years", sw: "Miaka 2–5" },
    minMonths: 24,
    slots: {
      morning: "meal",
      mid_morning: "snack",
      lunch: "meal",
      afternoon: "snack",
      dinner: "meal",
    },
    frequency: { en: "3 meals and 2 snacks a day.", sw: "Milo 3 na vitafunio 2 kwa siku." },
    portion: {
      en: "About 1 cup (250 ml) or more per meal, following the child’s appetite.",
      sw: "Takriban kikombe kimoja (ml 250) au zaidi kwa mlo, kulingana na hamu ya mtoto.",
    },
    texture: {
      en: "Family foods cut into small pieces. Keep round, hard foods out of reach.",
      sw: "Chakula cha familia kilichokatwa vipande vidogo. Weka vyakula vigumu na vya mviringo mbali na mtoto.",
    },
  },
};

export function ageBand(months: number): AgeBand {
  if (months < 6) return "0-6m";
  if (months < 9) return "6-8m";
  if (months < 12) return "9-11m";
  if (months < 24) return "12-23m";
  return "2-5y";
}

// WHO Minimum Dietary Diversity: 8 food groups. A child reaching 5 or more has a diverse diet.
export type FoodGroup =
  | "breast_milk"
  | "grains_roots"
  | "pulses_nuts_seeds"
  | "dairy"
  | "flesh"
  | "eggs"
  | "vit_a_fruit_veg"
  | "other_fruit_veg";
export const foodGroups: FoodGroup[] = [
  "breast_milk",
  "grains_roots",
  "pulses_nuts_seeds",
  "dairy",
  "flesh",
  "eggs",
  "vit_a_fruit_veg",
  "other_fruit_veg",
];
export const foodGroupCopy: Record<FoodGroup, Copy> = {
  breast_milk: { en: "Breast milk", sw: "Maziwa ya mama" },
  grains_roots: { en: "Grains, roots and tubers", sw: "Nafaka, mizizi na viazi" },
  pulses_nuts_seeds: { en: "Beans, peas, nuts and seeds", sw: "Maharage, kunde, karanga na mbegu" },
  dairy: { en: "Milk and milk products", sw: "Maziwa na bidhaa za maziwa" },
  flesh: { en: "Meat, fish, poultry and liver", sw: "Nyama, samaki, kuku na maini" },
  eggs: { en: "Eggs", sw: "Mayai" },
  vit_a_fruit_veg: {
    en: "Vitamin A-rich fruits and vegetables",
    sw: "Matunda na mboga zenye vitamini A",
  },
  other_fruit_veg: { en: "Other fruits and vegetables", sw: "Matunda na mboga nyingine" },
};

export type ShopCategory = "dry_staples" | "proteins" | "greens_vegetables" | "fruits" | "fats";
export const shopCategories: ShopCategory[] = [
  "dry_staples",
  "proteins",
  "greens_vegetables",
  "fruits",
  "fats",
];
export const shopCategoryCopy: Record<ShopCategory, Copy> = {
  dry_staples: { en: "Dry staples and flours", sw: "Nafaka kavu na unga" },
  proteins: { en: "Proteins", sw: "Vyakula vya protini" },
  greens_vegetables: { en: "Greens and vegetables", sw: "Mboga za majani na mboga nyingine" },
  fruits: { en: "Fruits", sw: "Matunda" },
  fats: { en: "Fats and oils", sw: "Mafuta" },
};

export type Food = {
  name: Copy;
  /** WHO MDD group, or null for fats and family-pot additions that are not a food group. */
  group: FoodGroup | null;
  shop: ShopCategory;
  /** 1 = cheapest. Low budgets use 1, moderate up to 2, flexible up to 3. */
  cost: 1 | 2 | 3;
  regions: Region[] | "all";
  allergens?: Allergen[];
  /** Whole nuts or seeds, or hard raw pieces: a choking risk for every child under 5. */
  chokingRisk?: boolean;
  /** Honey, added salt or added sugar: never for babies under 12 months. */
  under12Blocked?: "honey" | "salt" | "sugar";
};

const ALL = "all" as const;

export const foods = {
  // Grains, roots and tubers
  unga_lishe: {
    name: {
      en: "Lishe flour blend (maize, millet, sorghum)",
      sw: "Unga wa lishe (mahindi, ulezi, mtama)",
    },
    group: "grains_roots",
    shop: "dry_staples",
    cost: 1,
    regions: ALL,
  },
  unga_mahindi: {
    name: { en: "Maize flour", sw: "Unga wa mahindi" },
    group: "grains_roots",
    shop: "dry_staples",
    cost: 1,
    regions: ALL,
  },
  unga_mtama: {
    name: { en: "Sorghum flour", sw: "Unga wa mtama" },
    group: "grains_roots",
    shop: "dry_staples",
    cost: 1,
    regions: ["central", "lake", "southern"],
  },
  mchele: {
    name: { en: "Rice", sw: "Mchele" },
    group: "grains_roots",
    shop: "dry_staples",
    cost: 2,
    regions: ALL,
  },
  ndizi_kupika: {
    name: { en: "Cooking bananas (green)", sw: "Ndizi za kupika" },
    group: "grains_roots",
    shop: "greens_vegetables",
    cost: 1,
    regions: ["lake", "northern", "dar_coastal", "southern"],
  },
  viazi_mviringo: {
    name: { en: "Irish potatoes", sw: "Viazi mviringo" },
    group: "grains_roots",
    shop: "greens_vegetables",
    cost: 2,
    regions: ["northern", "southern", "dar_coastal", "central"],
  },
  muhogo: {
    name: { en: "Cassava", sw: "Muhogo" },
    group: "grains_roots",
    shop: "greens_vegetables",
    cost: 1,
    regions: ["dar_coastal", "lake", "southern"],
  },
  unga_ngano: {
    name: { en: "Wheat flour (for chapati)", sw: "Unga wa ngano (wa chapati)" },
    group: "grains_roots",
    shop: "dry_staples",
    cost: 2,
    regions: ALL,
    allergens: ["wheat"],
  },
  // Beans, peas, nuts and seeds
  maharage: {
    name: { en: "Beans", sw: "Maharage" },
    group: "pulses_nuts_seeds",
    shop: "proteins",
    cost: 1,
    regions: ALL,
  },
  kunde: {
    name: { en: "Cowpeas", sw: "Kunde" },
    group: "pulses_nuts_seeds",
    shop: "proteins",
    cost: 1,
    regions: ALL,
  },
  mbaazi: {
    name: { en: "Pigeon peas", sw: "Mbaazi" },
    group: "pulses_nuts_seeds",
    shop: "proteins",
    cost: 1,
    regions: ["dar_coastal", "southern", "central"],
  },
  unga_karanga: {
    name: { en: "Roasted groundnut flour", sw: "Unga wa karanga" },
    group: "pulses_nuts_seeds",
    shop: "dry_staples",
    cost: 1,
    regions: ALL,
    allergens: ["peanut"],
  },
  unga_ufuta: {
    name: { en: "Roasted sesame flour", sw: "Unga wa ufuta" },
    group: "pulses_nuts_seeds",
    shop: "dry_staples",
    cost: 1,
    regions: ["southern", "central", "dar_coastal"],
    allergens: ["sesame"],
  },
  unga_mbegu_maboga: {
    name: { en: "Roasted pumpkin seed flour", sw: "Unga wa mbegu za maboga" },
    group: "pulses_nuts_seeds",
    shop: "dry_staples",
    cost: 1,
    regions: ALL,
  },
  karanga_nzima: {
    name: { en: "Whole groundnuts", sw: "Karanga nzima" },
    group: "pulses_nuts_seeds",
    shop: "proteins",
    cost: 1,
    regions: ALL,
    allergens: ["peanut"],
    chokingRisk: true,
  },
  // Dairy
  maziwa: {
    name: { en: "Milk (boiled)", sw: "Maziwa (yaliyochemshwa)" },
    group: "dairy",
    shop: "proteins",
    cost: 2,
    regions: ["northern", "central", "lake", "southern"],
    allergens: ["milk"],
  },
  mtindi: {
    name: { en: "Fermented milk / yoghurt", sw: "Mtindi / maziwa lala" },
    group: "dairy",
    shop: "proteins",
    cost: 2,
    regions: ["northern", "central", "lake"],
    allergens: ["milk"],
  },
  // Meat, fish, poultry and liver
  unga_dagaa: {
    name: { en: "Dagaa powder (dried small fish, ground)", sw: "Unga wa dagaa" },
    group: "flesh",
    shop: "proteins",
    cost: 1,
    regions: ALL,
    allergens: ["fish"],
  },
  samaki: {
    name: { en: "Fish (boneless)", sw: "Samaki (bila miiba)" },
    group: "flesh",
    shop: "proteins",
    cost: 2,
    regions: ["dar_coastal", "lake", "southern"],
    allergens: ["fish"],
  },
  maini: {
    name: { en: "Liver", sw: "Maini" },
    group: "flesh",
    shop: "proteins",
    cost: 2,
    regions: ALL,
  },
  kuku: {
    name: { en: "Chicken", sw: "Kuku" },
    group: "flesh",
    shop: "proteins",
    cost: 3,
    regions: ALL,
  },
  nyama: {
    name: { en: "Beef (minced)", sw: "Nyama ya ng’ombe (ya kusaga)" },
    group: "flesh",
    shop: "proteins",
    cost: 3,
    regions: ALL,
  },
  // Eggs
  yai: {
    name: { en: "Egg", sw: "Yai" },
    group: "eggs",
    shop: "proteins",
    cost: 2,
    regions: ALL,
    allergens: ["egg"],
  },
  // Vitamin A-rich fruits and vegetables
  mchicha: {
    name: { en: "Amaranth leaves", sw: "Mchicha" },
    group: "vit_a_fruit_veg",
    shop: "greens_vegetables",
    cost: 1,
    regions: ALL,
  },
  matembele: {
    name: { en: "Sweet potato leaves", sw: "Matembele" },
    group: "vit_a_fruit_veg",
    shop: "greens_vegetables",
    cost: 1,
    regions: ALL,
  },
  majani_kunde: {
    name: { en: "Cowpea leaves", sw: "Majani ya kunde" },
    group: "vit_a_fruit_veg",
    shop: "greens_vegetables",
    cost: 1,
    regions: ["central", "southern", "lake"],
  },
  viazi_lishe: {
    name: { en: "Orange-fleshed sweet potato", sw: "Viazi lishe (vya rangi ya chungwa)" },
    group: "vit_a_fruit_veg",
    shop: "greens_vegetables",
    cost: 1,
    regions: ["lake", "southern", "central", "dar_coastal"],
  },
  maboga: {
    name: { en: "Pumpkin", sw: "Maboga" },
    group: "vit_a_fruit_veg",
    shop: "greens_vegetables",
    cost: 1,
    regions: ALL,
  },
  karoti: {
    name: { en: "Carrot (cooked)", sw: "Karoti (iliyopikwa)" },
    group: "vit_a_fruit_veg",
    shop: "greens_vegetables",
    cost: 2,
    regions: ["northern", "southern", "dar_coastal"],
  },
  papai: {
    name: { en: "Ripe papaya", sw: "Papai lililoiva" },
    group: "vit_a_fruit_veg",
    shop: "fruits",
    cost: 1,
    regions: ["dar_coastal", "lake", "southern"],
  },
  embe: {
    name: { en: "Ripe mango", sw: "Embe lililoiva" },
    group: "vit_a_fruit_veg",
    shop: "fruits",
    cost: 1,
    regions: ["dar_coastal", "southern", "lake", "central"],
  },
  // Other fruits and vegetables
  nyanya: {
    name: { en: "Tomato", sw: "Nyanya" },
    group: "other_fruit_veg",
    shop: "greens_vegetables",
    cost: 1,
    regions: ALL,
  },
  ndizi_mbivu: {
    name: { en: "Ripe banana", sw: "Ndizi mbivu" },
    group: "other_fruit_veg",
    shop: "fruits",
    cost: 1,
    regions: ALL,
  },
  parachichi: {
    name: { en: "Avocado", sw: "Parachichi" },
    group: "other_fruit_veg",
    shop: "fruits",
    cost: 1,
    regions: ["northern", "southern", "lake"],
  },
  pera: {
    name: { en: "Guava (vitamin C)", sw: "Pera (vitamini C)" },
    group: "other_fruit_veg",
    shop: "fruits",
    cost: 1,
    regions: ALL,
  },
  chungwa: {
    name: { en: "Orange (vitamin C)", sw: "Chungwa (vitamini C)" },
    group: "other_fruit_veg",
    shop: "fruits",
    cost: 1,
    regions: ALL,
  },
  karoti_mbichi: {
    name: { en: "Raw carrot sticks", sw: "Vipande vya karoti mbichi" },
    group: "vit_a_fruit_veg",
    shop: "greens_vegetables",
    cost: 2,
    regions: ["northern", "southern", "dar_coastal"],
    chokingRisk: true,
  },
  // Fats and family-pot additions
  mafuta_alizeti: {
    name: { en: "Sunflower oil", sw: "Mafuta ya alizeti" },
    group: null,
    shop: "fats",
    cost: 1,
    regions: ALL,
  },
  mafuta_mawese: {
    name: { en: "Red palm oil (a few drops)", sw: "Mafuta ya mawese (matone machache)" },
    group: null,
    shop: "fats",
    cost: 1,
    regions: ["lake", "dar_coastal"],
  },
  tui_nazi: {
    name: { en: "Coconut milk", sw: "Tui la nazi" },
    group: null,
    shop: "fats",
    cost: 1,
    regions: ["dar_coastal"],
  },
  chumvi: {
    name: { en: "Iodised salt (family pot)", sw: "Chumvi yenye madini joto (sufuria ya familia)" },
    group: null,
    shop: "dry_staples",
    cost: 1,
    regions: ALL,
    under12Blocked: "salt",
  },
  sukari: {
    name: { en: "Sugar", sw: "Sukari" },
    group: null,
    shop: "dry_staples",
    cost: 1,
    regions: ALL,
    under12Blocked: "sugar",
  },
  asali: {
    name: { en: "Honey", sw: "Asali" },
    group: null,
    shop: "dry_staples",
    cost: 2,
    regions: ALL,
    under12Blocked: "honey",
  },
} satisfies Record<string, Food>;

export type FoodKey = keyof typeof foods;
export const foodKeys = Object.keys(foods) as FoodKey[];

/** Foods a mother can tick as already at home. */
export const pantryOptions: FoodKey[] = [
  "unga_lishe",
  "unga_mahindi",
  "mchele",
  "maharage",
  "kunde",
  "unga_karanga",
  "unga_dagaa",
  "yai",
  "maziwa",
  "mchicha",
  "matembele",
  "viazi_lishe",
  "ndizi_kupika",
  "ndizi_mbivu",
  "parachichi",
  "mafuta_alizeti",
];

// When a food is out of reach (region, budget or allergy), use the first workable option. Each
// option keeps the nutrients: protein and iron for flesh foods, protein and fat for eggs and milk,
// vitamin A for orange and green foods.
export const swaps: Partial<Record<FoodKey, { options: FoodKey[][]; why: Copy }>> = {
  kuku: {
    options: [["unga_dagaa", "maharage", "pera"], ["maini"], ["yai", "kunde"]],
    why: {
      en: "Dagaa powder with beans and a vitamin C fruit gives protein and iron for much less money.",
      sw: "Unga wa dagaa pamoja na maharage na tunda lenye vitamini C hutoa protini na madini chuma kwa gharama ndogo.",
    },
  },
  nyama: {
    options: [["unga_dagaa", "maharage", "pera"], ["maini"], ["yai", "kunde"]],
    why: {
      en: "Dagaa powder with beans and a vitamin C fruit gives protein and iron for much less money.",
      sw: "Unga wa dagaa pamoja na maharage na tunda lenye vitamini C hutoa protini na madini chuma kwa gharama ndogo.",
    },
  },
  samaki: {
    options: [["unga_dagaa"], ["maini"], ["yai", "maharage"]],
    why: {
      en: "Dagaa powder keeps the fish protein and calcium at a lower cost.",
      sw: "Unga wa dagaa hutoa protini na kalsiamu ya samaki kwa gharama ndogo.",
    },
  },
  maini: {
    options: [
      ["unga_dagaa", "maharage", "chungwa"],
      ["yai", "kunde"],
    ],
    why: {
      en: "Dagaa with beans and a vitamin C fruit replaces the iron in liver.",
      sw: "Dagaa pamoja na maharage na tunda lenye vitamini C huchukua nafasi ya madini chuma ya maini.",
    },
  },
  yai: {
    options: [
      ["kunde", "unga_mbegu_maboga"],
      ["maharage", "unga_karanga"],
    ],
    why: {
      en: "Cowpeas with pumpkin seed flour give protein and healthy fat.",
      sw: "Kunde pamoja na unga wa mbegu za maboga hutoa protini na mafuta mazuri.",
    },
  },
  maziwa: {
    options: [
      ["unga_karanga", "unga_dagaa"],
      ["unga_ufuta", "unga_dagaa"],
      ["unga_mbegu_maboga", "maharage"],
    ],
    why: {
      en: "Groundnut or sesame flour with dagaa adds the energy, protein and calcium that milk gives.",
      sw: "Unga wa karanga au ufuta pamoja na dagaa huongeza nishati, protini na kalsiamu ambayo maziwa hutoa.",
    },
  },
  mtindi: {
    options: [
      ["unga_karanga", "ndizi_mbivu"],
      ["unga_mbegu_maboga", "ndizi_mbivu"],
    ],
    why: {
      en: "A ripe banana with groundnut or pumpkin seed flour is an energy-dense snack without milk.",
      sw: "Ndizi mbivu pamoja na unga wa karanga au mbegu za maboga ni kitafunio chenye nishati bila maziwa.",
    },
  },
  karoti: {
    options: [["maboga"], ["viazi_lishe"], ["matembele"]],
    why: {
      en: "Pumpkin, orange sweet potato or dark green leaves give the same vitamin A.",
      sw: "Maboga, viazi lishe au mboga za majani hutoa vitamini A ile ile.",
    },
  },
  papai: {
    options: [["embe"], ["maboga"], ["matembele"]],
    why: {
      en: "Mango, pumpkin or dark green leaves give the same vitamin A.",
      sw: "Embe, maboga au mboga za majani hutoa vitamini A ile ile.",
    },
  },
  embe: {
    options: [["papai"], ["maboga"], ["matembele"]],
    why: {
      en: "Papaya, pumpkin or dark green leaves give the same vitamin A.",
      sw: "Papai, maboga au mboga za majani hutoa vitamini A ile ile.",
    },
  },
  viazi_lishe: {
    options: [["maboga"], ["matembele", "viazi_mviringo"], ["mchicha", "ndizi_kupika"]],
    why: {
      en: "Pumpkin or green leaves keep the vitamin A.",
      sw: "Maboga au mboga za majani hutoa vitamini A.",
    },
  },
  majani_kunde: {
    options: [["matembele"], ["mchicha"]],
    why: {
      en: "Any dark green leaves give vitamin A and iron.",
      sw: "Mboga yoyote ya majani yenye rangi ya kijani kibichi hutoa vitamini A na madini chuma.",
    },
  },
  parachichi: {
    options: [
      ["ndizi_mbivu", "unga_karanga"],
      ["ndizi_mbivu", "unga_mbegu_maboga"],
    ],
    why: {
      en: "A banana with a seed or groundnut flour adds energy and healthy fat.",
      sw: "Ndizi pamoja na unga wa mbegu au karanga huongeza nishati na mafuta mazuri.",
    },
  },
  mchele: {
    options: [["unga_mahindi"], ["ndizi_kupika"]],
    why: {
      en: "Maize or cooking bananas give the same energy.",
      sw: "Mahindi au ndizi za kupika hutoa nishati ile ile.",
    },
  },
  viazi_mviringo: {
    options: [["ndizi_kupika"], ["muhogo"], ["viazi_lishe"]],
    why: {
      en: "Cooking bananas or cassava give the same energy.",
      sw: "Ndizi za kupika au muhogo hutoa nishati ile ile.",
    },
  },
  unga_mtama: {
    options: [["unga_lishe"], ["unga_mahindi"]],
    why: {
      en: "A lishe blend or maize flour gives the same energy.",
      sw: "Unga wa lishe au wa mahindi hutoa nishati ile ile.",
    },
  },
  ndizi_kupika: {
    options: [["viazi_mviringo"], ["muhogo"], ["viazi_lishe"]],
    why: {
      en: "Potatoes or cassava give the same energy.",
      sw: "Viazi au muhogo hutoa nishati ile ile.",
    },
  },
  muhogo: {
    options: [["ndizi_kupika"], ["viazi_mviringo"], ["unga_mahindi"]],
    why: {
      en: "Cooking bananas or potatoes give the same energy.",
      sw: "Ndizi za kupika au viazi hutoa nishati ile ile.",
    },
  },
  unga_ngano: {
    options: [["unga_mahindi"], ["ndizi_kupika"]],
    why: {
      en: "Soft maize or banana replaces wheat.",
      sw: "Mahindi laini au ndizi huchukua nafasi ya ngano.",
    },
  },
  unga_karanga: {
    options: [["unga_mbegu_maboga"], ["unga_ufuta"], ["maharage"]],
    why: {
      en: "Pumpkin seed or sesame flour gives the same healthy fat and protein.",
      sw: "Unga wa mbegu za maboga au ufuta hutoa mafuta mazuri na protini ile ile.",
    },
  },
  unga_ufuta: {
    options: [["unga_mbegu_maboga"], ["unga_karanga"], ["maharage"]],
    why: {
      en: "Pumpkin seed or groundnut flour gives the same healthy fat and protein.",
      sw: "Unga wa mbegu za maboga au karanga hutoa mafuta mazuri na protini ile ile.",
    },
  },
  unga_dagaa: {
    options: [["maini"], ["yai", "maharage"], ["maharage", "chungwa"]],
    why: {
      en: "Liver, egg or beans with a vitamin C fruit keep the protein and iron.",
      sw: "Maini, yai au maharage pamoja na tunda lenye vitamini C hutoa protini na madini chuma.",
    },
  },
  mbaazi: {
    options: [["maharage"], ["kunde"]],
    why: {
      en: "Beans or cowpeas give the same protein.",
      sw: "Maharage au kunde hutoa protini ile ile.",
    },
  },
  pera: {
    options: [["chungwa"], ["papai"], ["nyanya"]],
    why: {
      en: "Another vitamin C fruit helps the body take up iron.",
      sw: "Tunda lingine lenye vitamini C husaidia mwili kufyonza madini chuma.",
    },
  },
  chungwa: {
    options: [["pera"], ["papai"], ["nyanya"]],
    why: {
      en: "Another vitamin C fruit helps the body take up iron.",
      sw: "Tunda lingine lenye vitamini C husaidia mwili kufyonza madini chuma.",
    },
  },
  karanga_nzima: {
    options: [["unga_karanga"], ["unga_mbegu_maboga"]],
    why: {
      en: "Whole nuts can choke a young child: use them roasted and ground instead.",
      sw: "Karanga nzima zinaweza kumkaba mtoto mdogo: zitumie zikiwa zimekaangwa na kusagwa.",
    },
  },
  karoti_mbichi: {
    options: [["karoti"], ["maboga"]],
    why: {
      en: "Hard raw pieces can choke a young child: cook carrot until soft.",
      sw: "Vipande vigumu vibichi vinaweza kumkaba mtoto mdogo: pika karoti hadi ilainike.",
    },
  },
  mafuta_mawese: {
    options: [["mafuta_alizeti"]],
    why: { en: "Any cooking oil adds energy.", sw: "Mafuta yoyote ya kupikia huongeza nishati." },
  },
  tui_nazi: {
    options: [["mafuta_alizeti"]],
    why: {
      en: "A spoon of oil adds the same energy.",
      sw: "Kijiko cha mafuta huongeza nishati ile ile.",
    },
  },
};

export type Recipe = {
  id: string;
  name: Copy;
  use: "meal" | "snack";
  ingredients: FoodKey[];
  /** Family-pot extras. The engine drops them for babies (and anything blocked for the child). */
  extras?: FoodKey[];
  steps: { en: string[]; sw: string[] };
};

// 12 affordable meals plus simple snacks. Amounts follow the band's portion size.
export const recipes: Recipe[] = [
  {
    id: "uji_lishe",
    name: { en: "Enriched lishe porridge", sw: "Uji wa lishe ulioboreshwa" },
    use: "meal",
    ingredients: ["unga_lishe", "unga_karanga", "unga_dagaa", "unga_mbegu_maboga"],
    extras: ["sukari"],
    steps: {
      en: [
        "Mix 2 tablespoons lishe flour with cold water, then stir into boiling water.",
        "Cook for 10–15 minutes, stirring, until thick enough to stay on a spoon.",
        "Stir in 1 teaspoon each of groundnut, dagaa and pumpkin seed flour and cook 2 more minutes.",
      ],
      sw: [
        "Changanya vijiko 2 vikubwa vya unga wa lishe na maji baridi, kisha koroga kwenye maji yanayochemka.",
        "Pika kwa dakika 10–15 ukikoroga, hadi uwe mzito kiasi cha kukaa kwenye kijiko.",
        "Ongeza kijiko kidogo kimoja kimoja cha unga wa karanga, dagaa na mbegu za maboga, pika dakika 2 zaidi.",
      ],
    },
  },
  {
    id: "viazi_lishe_mchicha",
    name: {
      en: "Mashed orange sweet potato with mchicha and beans",
      sw: "Viazi lishe vilivyopondwa na mchicha na maharage",
    },
    use: "meal",
    ingredients: ["viazi_lishe", "mchicha", "maharage", "mafuta_alizeti"],
    extras: ["chumvi"],
    steps: {
      en: [
        "Boil the sweet potato until soft. Cook the beans until very soft.",
        "Wash the mchicha well, chop and simmer for 3–5 minutes.",
        "Mash everything together with a few drops of oil.",
      ],
      sw: [
        "Chemsha viazi lishe hadi vilainike. Pika maharage hadi yalainike sana.",
        "Osha mchicha vizuri, ukate na uchemshe kwa dakika 3–5.",
        "Ponda vyote pamoja na matone machache ya mafuta.",
      ],
    },
  },
  {
    id: "ndizi_maharage_parachichi",
    name: { en: "Banana, beans and avocado mash", sw: "Ndizi, maharage na parachichi" },
    use: "meal",
    ingredients: ["ndizi_kupika", "maharage", "parachichi"],
    extras: ["chumvi"],
    steps: {
      en: [
        "Peel and boil the cooking bananas until soft.",
        "Add well-cooked beans and mash together.",
        "Mash in ripe avocado just before serving.",
      ],
      sw: [
        "Menya na uchemshe ndizi za kupika hadi zilainike.",
        "Ongeza maharage yaliyoiva vizuri na uponde pamoja.",
        "Ponda parachichi lililoiva ndani yake kabla ya kula.",
      ],
    },
  },
  {
    id: "ugali_dagaa_matembele",
    name: { en: "Soft ugali with dagaa and matembele", sw: "Ugali laini na dagaa na matembele" },
    use: "meal",
    ingredients: ["unga_mahindi", "unga_dagaa", "matembele", "nyanya", "mafuta_alizeti"],
    extras: ["chumvi"],
    steps: {
      en: [
        "Make soft ugali with more water than usual.",
        "Cook chopped matembele with tomato and a little oil until very soft, then stir in dagaa powder.",
        "Mash the soft ugali into the sauce.",
      ],
      sw: [
        "Pika ugali laini kwa maji mengi kuliko kawaida.",
        "Pika matembele yaliyokatwa na nyanya na mafuta kidogo hadi yalainike sana, kisha ongeza unga wa dagaa.",
        "Ponda ugali laini ndani ya mchuzi.",
      ],
    },
  },
  {
    id: "uji_mtama_maziwa",
    name: { en: "Sorghum porridge with milk", sw: "Uji wa mtama na maziwa" },
    use: "meal",
    ingredients: ["unga_mtama", "maziwa", "unga_karanga"],
    extras: ["sukari"],
    steps: {
      en: [
        "Cook sorghum porridge thick, stirring well.",
        "Stir in boiled milk and a teaspoon of groundnut flour.",
        "Let it cool to warm before feeding.",
      ],
      sw: [
        "Pika uji mzito wa mtama ukikoroga vizuri.",
        "Ongeza maziwa yaliyochemshwa na kijiko kidogo cha unga wa karanga.",
        "Acha upoe kiasi kabla ya kumlisha.",
      ],
    },
  },
  {
    id: "yai_papai",
    name: { en: "Mashed egg with papaya", sw: "Yai lililopondwa na papai" },
    use: "meal",
    ingredients: ["yai", "unga_lishe", "papai"],
    steps: {
      en: [
        "Boil the egg for 10 minutes until fully cooked.",
        "Mash the egg into a little thick lishe porridge.",
        "Serve mashed ripe papaya on the side.",
      ],
      sw: [
        "Chemsha yai kwa dakika 10 hadi liive kabisa.",
        "Ponda yai ndani ya uji mzito wa lishe.",
        "Pakua papai lililopondwa pembeni.",
      ],
    },
  },
  {
    id: "wali_samaki_karoti",
    name: { en: "Soft rice with fish and carrot", sw: "Wali laini na samaki na karoti" },
    use: "meal",
    ingredients: ["mchele", "samaki", "karoti", "mafuta_alizeti"],
    extras: ["chumvi"],
    steps: {
      en: [
        "Cook rice soft with extra water.",
        "Steam the fish and remove every bone. Cook the carrot until soft.",
        "Mash or chop finely and mix together.",
      ],
      sw: [
        "Pika wali laini kwa maji ya ziada.",
        "Pika samaki kwa mvuke na utoe miiba yote. Pika karoti hadi ilainike.",
        "Ponda au katakata vizuri na uchanganye.",
      ],
    },
  },
  {
    id: "mtori_maini",
    name: { en: "Banana mtori with liver", sw: "Mtori wa ndizi na maini" },
    use: "meal",
    ingredients: ["ndizi_kupika", "maini", "nyanya", "karoti"],
    extras: ["chumvi"],
    steps: {
      en: [
        "Boil cooking bananas with tomato and carrot until very soft.",
        "Cook the liver well and chop it finely.",
        "Mash the bananas into a thick soup and stir in the liver.",
      ],
      sw: [
        "Chemsha ndizi za kupika na nyanya na karoti hadi zilainike sana.",
        "Pika maini hadi yaive vizuri na uyakatekate.",
        "Ponda ndizi kuwa supu nzito na uongeze maini.",
      ],
    },
  },
  {
    id: "kunde_wali",
    name: { en: "Cowpeas with soft rice and tomato", sw: "Kunde na wali laini na nyanya" },
    use: "meal",
    ingredients: ["kunde", "mchele", "nyanya", "mafuta_alizeti"],
    extras: ["chumvi"],
    steps: {
      en: [
        "Cook cowpeas until very soft.",
        "Cook with tomato and a little oil.",
        "Serve with soft rice, mashed together as the child needs.",
      ],
      sw: [
        "Pika kunde hadi zilainike sana.",
        "Pika pamoja na nyanya na mafuta kidogo.",
        "Pakua na wali laini, mkiponda pamoja kulingana na mahitaji ya mtoto.",
      ],
    },
  },
  {
    id: "maboga_karanga",
    name: { en: "Pumpkin with groundnut sauce", sw: "Maboga kwa mchuzi wa karanga" },
    use: "meal",
    ingredients: ["maboga", "unga_karanga", "unga_mahindi"],
    extras: ["chumvi"],
    steps: {
      en: [
        "Boil pumpkin pieces until soft.",
        "Stir groundnut flour into a little water and simmer into a smooth sauce for 5 minutes.",
        "Mash the pumpkin into the sauce and serve with soft ugali.",
      ],
      sw: [
        "Chemsha vipande vya maboga hadi vilainike.",
        "Koroga unga wa karanga kwenye maji kidogo na uchemshe kuwa mchuzi laini kwa dakika 5.",
        "Ponda maboga ndani ya mchuzi na upakue na ugali laini.",
      ],
    },
  },
  {
    id: "chapati_mtindi",
    name: {
      en: "Soft chapati pieces with yoghurt and mango",
      sw: "Vipande vya chapati laini na mtindi na embe",
    },
    use: "meal",
    ingredients: ["unga_ngano", "mtindi", "embe", "mafuta_alizeti"],
    steps: {
      en: [
        "Tear soft chapati into small pieces.",
        "Serve with fermented milk or yoghurt.",
        "Add ripe mango cut into small soft pieces.",
      ],
      sw: [
        "Kata chapati laini vipande vidogo.",
        "Pakua na mtindi au maziwa lala.",
        "Ongeza embe lililoiva lililokatwa vipande vidogo laini.",
      ],
    },
  },
  {
    id: "kuku_viazi_mboga",
    name: {
      en: "Chicken stew with potatoes and greens",
      sw: "Mchuzi wa kuku na viazi na mboga za majani",
    },
    use: "meal",
    ingredients: ["kuku", "viazi_mviringo", "mchicha", "nyanya", "mafuta_alizeti"],
    extras: ["chumvi"],
    steps: {
      en: [
        "Cook the chicken until well done, then remove bones and skin and chop finely.",
        "Add potatoes, tomato and chopped mchicha and cook until soft.",
        "Mash or chop the child’s portion to the right texture.",
      ],
      sw: [
        "Pika kuku hadi aive vizuri, toa mifupa na ngozi na umkatekate vizuri.",
        "Ongeza viazi, nyanya na mchicha uliokatwa, pika hadi vilainike.",
        "Ponda au katakata sehemu ya mtoto kulingana na umri wake.",
      ],
    },
  },
  // Snacks
  {
    id: "snack_ndizi_karanga",
    name: { en: "Ripe banana with groundnut flour", sw: "Ndizi mbivu na unga wa karanga" },
    use: "snack",
    ingredients: ["ndizi_mbivu", "unga_karanga"],
    steps: {
      en: ["Mash a ripe banana and stir in a teaspoon of groundnut flour."],
      sw: ["Ponda ndizi mbivu na uongeze kijiko kidogo cha unga wa karanga."],
    },
  },
  {
    id: "snack_parachichi",
    name: { en: "Avocado", sw: "Parachichi" },
    use: "snack",
    ingredients: ["parachichi"],
    steps: {
      en: ["Mash or cut ripe avocado into soft pieces."],
      sw: ["Ponda au kata parachichi lililoiva vipande laini."],
    },
  },
  {
    id: "snack_papai",
    name: { en: "Papaya", sw: "Papai" },
    use: "snack",
    ingredients: ["papai"],
    steps: {
      en: ["Mash or cut ripe papaya into soft pieces."],
      sw: ["Ponda au kata papai lililoiva vipande laini."],
    },
  },
  {
    id: "snack_embe",
    name: { en: "Mango", sw: "Embe" },
    use: "snack",
    ingredients: ["embe"],
    steps: {
      en: ["Mash or cut ripe mango into soft pieces."],
      sw: ["Ponda au kata embe lililoiva vipande laini."],
    },
  },
  {
    id: "snack_yai",
    name: { en: "Boiled egg", sw: "Yai la kuchemsha" },
    use: "snack",
    ingredients: ["yai"],
    steps: {
      en: ["Boil until fully cooked; mash or cut into small pieces."],
      sw: ["Chemsha hadi liive kabisa; ponda au kata vipande vidogo."],
    },
  },
  {
    id: "snack_mtindi",
    name: { en: "Yoghurt with banana", sw: "Mtindi na ndizi" },
    use: "snack",
    ingredients: ["mtindi", "ndizi_mbivu"],
    steps: {
      en: ["Mix fermented milk with mashed ripe banana."],
      sw: ["Changanya mtindi na ndizi mbivu iliyopondwa."],
    },
  },
  {
    id: "snack_viazi",
    name: { en: "Orange sweet potato pieces", sw: "Vipande vya viazi lishe" },
    use: "snack",
    ingredients: ["viazi_lishe"],
    steps: {
      en: ["Boil until soft and cut into finger-sized pieces."],
      sw: ["Chemsha hadi vilainike na ukate vipande vya kushika kwa vidole."],
    },
  },
  {
    id: "snack_chungwa",
    name: { en: "Orange segments", sw: "Vipande vya chungwa" },
    use: "snack",
    ingredients: ["chungwa"],
    steps: {
      en: ["Peel and remove seeds and tough skin; give soft pieces."],
      sw: ["Menya na utoe mbegu na ganda gumu; mpe vipande laini."],
    },
  },
];

export type PrepStep = { id: string; title: Copy; detail: Copy; keeps: Copy; uses: FoodKey[] };

// Batch prep that needs no fridge: roasted, pounded flours keep in a dry, airtight jar.
export const prepNoFridge: PrepStep[] = [
  {
    id: "karanga",
    title: {
      en: "Roast and pound groundnut flour (unga wa karanga)",
      sw: "Kaanga na utwange unga wa karanga",
    },
    detail: {
      en: "Sort out mouldy or shrivelled nuts first (mould can carry aflatoxin). Roast in a dry pan until golden, cool, remove skins, then pound or grind fine.",
      sw: "Kwanza ondoa karanga zenye ukungu au zilizosinyaa (ukungu unaweza kuwa na sumu kuvu). Kaanga kwenye kikaango kikavu hadi ziwe za dhahabu, poza, toa maganda, kisha twanga au saga laini.",
    },
    keeps: {
      en: "Up to 2 weeks in a clean, dry, airtight jar.",
      sw: "Hadi wiki 2 kwenye chombo safi, kikavu, kinachofunga vizuri.",
    },
    uses: ["unga_karanga"],
  },
  {
    id: "ufuta",
    title: {
      en: "Roast and grind sesame flour (unga wa ufuta)",
      sw: "Kaanga na usage unga wa ufuta",
    },
    detail: {
      en: "Wash and dry sesame, roast lightly until it smells nutty, cool and grind fine.",
      sw: "Osha na ukaushe ufuta, kaanga kidogo hadi unukie, poza na usage laini.",
    },
    keeps: { en: "Up to 2 weeks airtight.", sw: "Hadi wiki 2 kwenye chombo kinachofunga vizuri." },
    uses: ["unga_ufuta"],
  },
  {
    id: "dagaa",
    title: { en: "Make dagaa powder (unga wa dagaa)", sw: "Tengeneza unga wa dagaa" },
    detail: {
      en: "Pick out sand and stones, rinse, dry in the sun or roast in a dry pan until crisp, then pound to a fine powder.",
      sw: "Chagua mchanga na mawe, osha, kausha juani au kaanga kwenye kikaango kikavu hadi yakauke, kisha twanga kuwa unga laini.",
    },
    keeps: {
      en: "Up to 1 month in a dry, airtight jar.",
      sw: "Hadi mwezi 1 kwenye chombo kikavu kinachofunga vizuri.",
    },
    uses: ["unga_dagaa"],
  },
  {
    id: "maboga",
    title: {
      en: "Roast and grind pumpkin seeds (unga wa mbegu za maboga)",
      sw: "Kaanga na usage mbegu za maboga",
    },
    detail: {
      en: "Wash and sun-dry seeds from your pumpkins, roast until crisp, cool and grind fine with the shells.",
      sw: "Osha na kausha juani mbegu za maboga yako, kaanga hadi zikauke, poza na usage laini pamoja na maganda.",
    },
    keeps: { en: "Up to 2 weeks airtight.", sw: "Hadi wiki 2 kwenye chombo kinachofunga vizuri." },
    uses: ["unga_mbegu_maboga"],
  },
  {
    id: "lishe",
    title: { en: "Mix a dry lishe flour blend", sw: "Changanya unga mkavu wa lishe" },
    detail: {
      en: "Mix maize, millet or sorghum flour with the roasted flours above (for example 4 cups grain flour to 1 cup groundnut or seed flour). Keep dagaa powder separate and add it when cooking.",
      sw: "Changanya unga wa mahindi, ulezi au mtama na unga uliokaangwa hapo juu (kwa mfano vikombe 4 vya nafaka kwa kikombe 1 cha karanga au mbegu). Weka unga wa dagaa peke yake na uongeze wakati wa kupika.",
    },
    keeps: {
      en: "Up to 2 weeks airtight. Smell before use: throw away if it smells sour or musty.",
      sw: "Hadi wiki 2 kwenye chombo kinachofunga vizuri. Nusa kabla ya kutumia: tupa ukinusa uchachu au uvundo.",
    },
    uses: ["unga_lishe", "unga_mahindi", "unga_mtama"],
  },
];

export const prepWithFridge: PrepStep[] = [
  {
    id: "beans",
    title: {
      en: "Pre-boil beans, cowpeas or pigeon peas",
      sw: "Chemsha mapema maharage, kunde au mbaazi",
    },
    detail: {
      en: "Soak overnight, boil until very soft, cool quickly and store covered in the fridge in meal-sized portions.",
      sw: "Loweka usiku, chemsha hadi yalainike sana, poza haraka na uhifadhi kwenye friji yakiwa yamefunikwa kwa sehemu za mlo mmoja.",
    },
    keeps: {
      en: "2–3 days in the fridge, or up to 1 month frozen.",
      sw: "Siku 2–3 kwenye friji, au hadi mwezi 1 kwenye jokofu la barafu.",
    },
    uses: ["maharage", "kunde", "mbaazi"],
  },
  {
    id: "greens",
    title: { en: "Blanch greens", sw: "Chemsha mboga za majani kidogo" },
    detail: {
      en: "Wash mchicha, matembele or cowpea leaves well, boil for 1–2 minutes, cool, chop and store covered.",
      sw: "Osha mchicha, matembele au majani ya kunde vizuri, chemsha dakika 1–2, poza, katakata na uhifadhi ukiwa umefunikwa.",
    },
    keeps: { en: "Up to 2 days in the fridge.", sw: "Hadi siku 2 kwenye friji." },
    uses: ["mchicha", "matembele", "majani_kunde"],
  },
  {
    id: "mash",
    title: { en: "Cook and portion mashes", sw: "Pika na ugawe vyakula vilivyopondwa" },
    detail: {
      en: "Boiled sweet potato, pumpkin or banana can be mashed and stored in small covered cups.",
      sw: "Viazi lishe, maboga au ndizi vilivyochemshwa vinaweza kupondwa na kuhifadhiwa kwenye vikombe vidogo vilivyofunikwa.",
    },
    keeps: { en: "1 day in the fridge.", sw: "Siku 1 kwenye friji." },
    uses: ["viazi_lishe", "maboga", "ndizi_kupika"],
  },
];

export const prepRules: { fridge: Copy[]; always: Copy[] } = {
  fridge: [
    {
      en: "Reheat only the portion you will use, until steaming hot all the way through, then cool to warm.",
      sw: "Pasha moto sehemu utakayotumia tu, hadi itoe mvuke kote, kisha iache ipoe kiasi.",
    },
    {
      en: "Reheat once only. Throw away what the child leaves.",
      sw: "Pasha moto mara moja tu. Tupa chakula alichobakiza mtoto.",
    },
  ],
  always: [
    {
      en: "Wash your hands and the child’s hands with soap before preparing food and before eating.",
      sw: "Nawa mikono yako na ya mtoto kwa sabuni kabla ya kuandaa chakula na kabla ya kula.",
    },
    {
      en: "Use clean utensils and a clean cup, not a feeding bottle.",
      sw: "Tumia vyombo safi na kikombe safi, si chupa ya kunyonyeshea.",
    },
    {
      en: "Without a fridge, cook fresh porridge and mashes for each meal and give them within 2 hours.",
      sw: "Bila friji, pika uji na vyakula vilivyopondwa vipya kwa kila mlo na umpe ndani ya saa 2.",
    },
    {
      en: "Keep flours dry and covered, away from insects and damp.",
      sw: "Weka unga ukiwa mkavu na umefunikwa, mbali na wadudu na unyevu.",
    },
  ],
};

export type RedFlag = "severe_wasting" | "bilateral_oedema" | "refusing_feeds" | "severe_illness";
export const redFlags: RedFlag[] = [
  "severe_wasting",
  "bilateral_oedema",
  "refusing_feeds",
  "severe_illness",
];
export const redFlagCopy: Record<RedFlag, Copy> = {
  severe_wasting: {
    en: "The child looks very thin (visible ribs, loose skin, “old man” face)",
    sw: "Mtoto anaonekana mwembamba sana (mbavu zinaonekana, ngozi imelegea, uso wa kizee)",
  },
  bilateral_oedema: {
    en: "Swelling of both feet (a dent stays when you press)",
    sw: "Kuvimba kwa miguu yote miwili (shimo linabaki ukibonyeza)",
  },
  refusing_feeds: {
    en: "The child refuses all feeds or drinks",
    sw: "Mtoto anakataa kunyonya, kula na kunywa kabisa",
  },
  severe_illness: {
    en: "Very sick: very sleepy, fits, vomiting everything or fast breathing",
    sw: "Mgonjwa sana: usingizi mwingi, degedege, anatapika kila kitu au anapumua haraka",
  },
};
