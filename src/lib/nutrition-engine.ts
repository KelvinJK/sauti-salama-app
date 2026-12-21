import {
  ageBand,
  bandRules,
  foodGroups,
  foods as defaultFoods,
  prepNoFridge,
  prepRules,
  prepWithFridge,
  recipes as defaultRecipes,
  shopCategories,
  slots,
  swaps as defaultSwaps,
  type AgeBand,
  type Allergen,
  type BandRule,
  type BreastfeedingStatus,
  type BudgetTier,
  type Copy,
  type Food,
  type FoodGroup,
  type FoodKey,
  type PrepStep,
  type Recipe,
  type RedFlag,
  type Region,
  type ShopCategory,
  type Slot,
  type SlotUse,
} from "./nutrition-data";

// Deterministic: the same intake always gives the same week. No randomness, no clock.

export type NutritionInput = {
  age_months: number;
  breastfeeding_status: BreastfeedingStatus;
  allergies: Allergen[];
  budget_tier: BudgetTier;
  region: Region;
  has_fridge: boolean;
  pantry_items: FoodKey[];
  red_flags?: RedFlag[];
};

export type Dataset = {
  foods: Record<FoodKey, Food>;
  recipes: Recipe[];
  swaps: Partial<Record<FoodKey, { options: FoodKey[][]; why: Copy }>>;
};
const defaultDataset: Dataset = {
  foods: defaultFoods,
  recipes: defaultRecipes,
  swaps: defaultSwaps,
};

export type SwapNote = { from: FoodKey; to: FoodKey[]; why: Copy };
export type PlannedItem = {
  recipeId: string;
  name: Copy;
  use: "meal" | "snack";
  foods: FoodKey[];
  groups: FoodGroup[];
  swaps: SwapNote[];
  steps: { en: string[]; sw: string[] };
};
export type SlotEntry = { slot: Slot; use: SlotUse; item: PlannedItem | null };
export type DayPlan = { day: number; entries: SlotEntry[]; groups: FoodGroup[] };
export type ShoppingItem = { food: FoodKey; name: Copy; timesUsed: number; atHome: boolean };
export type ShoppingGroup = { category: ShopCategory; items: ShoppingItem[] };
export type PrepPlaybook = { hasFridge: boolean; steps: PrepStep[]; rules: Copy[] };

type Base = { band: AgeBand; rule: BandRule; urgent: RedFlag[] };
export type NutritionResult =
  | (Base & { kind: "exclusive_breastfeeding"; guidance: Copy[] })
  | (Base & {
      kind: "timetable";
      days: DayPlan[];
      diversity: {
        groups: FoodGroup[];
        score: number;
        target: number;
        met: boolean;
        daysMeetingTarget: number;
      };
      shopping: ShoppingGroup[];
      swapNotes: SwapNote[];
      prep: PrepPlaybook;
      notes: Copy[];
    });

export const DIVERSITY_TARGET = 5;
const TIER_MAX: Record<BudgetTier, number> = { low: 1, moderate: 2, flexible: 3 };

// ---------- Gate 1: age and texture ----------

export function gateAge(ageMonths: number): { band: AgeBand; rule: BandRule } {
  const band = ageBand(Math.max(0, Math.floor(ageMonths)));
  return { band, rule: bandRules[band] };
}

export const exclusiveBreastfeedingGuidance: Copy[] = [
  {
    en: "Give breast milk only until 6 months: no water, tea, uji or other foods.",
    sw: "Mpe maziwa ya mama pekee hadi miezi 6: bila maji, chai, uji wala vyakula vingine.",
  },
  {
    en: "Breastfeed whenever the baby wants, day and night, at least 8 times in 24 hours.",
    sw: "Mnyonyeshe kila anapohitaji, mchana na usiku, angalau mara 8 kwa saa 24.",
  },
  {
    en: "Eat well yourself: an extra meal a day and plenty to drink help you make milk.",
    sw: "Kula vizuri wewe mwenyewe: mlo mmoja wa ziada kwa siku na vinywaji vya kutosha vinakusaidia kutoa maziwa.",
  },
  {
    en: "If you are not breastfeeding, or feeding is hard, ask a health worker about safe options. Do not give other milks or porridge without advice.",
    sw: "Ikiwa hunyonyeshi, au kunyonyesha ni kugumu, muulize mhudumu wa afya kuhusu njia salama. Usimpe maziwa mengine wala uji bila ushauri.",
  },
  {
    en: "Come back when the baby is close to 6 months for a first-foods plan.",
    sw: "Rudi mtoto akikaribia miezi 6 upate mpango wa vyakula vya kwanza.",
  },
];

// ---------- Gate 2: hard safety blocker ----------

export type BlockReason = "allergy" | "choking" | "under_12m";

/** Why a food can never be given to this child, or null when it is safe. */
export function blockReason(
  food: Food,
  input: Pick<NutritionInput, "age_months" | "allergies">,
): BlockReason | null {
  if (food.allergens?.some((a) => input.allergies.includes(a))) return "allergy";
  if (food.chokingRisk) return "choking";
  if (food.under12Blocked && input.age_months < 12) return "under_12m";
  return null;
}

// ---------- Gate 3: availability, budget, swaps, diversity ----------

function reachable(key: FoodKey, food: Food, input: NutritionInput) {
  if (input.pantry_items.includes(key)) return true;
  const inRegion = food.regions === "all" || food.regions.includes(input.region);
  return inRegion && food.cost <= TIER_MAX[input.budget_tier];
}

/** The foods to use in place of `key` for this child, or null when nothing workable is left. */
export function resolveFood(
  key: FoodKey,
  input: NutritionInput,
  data: Dataset = defaultDataset,
): { foods: FoodKey[]; swap: SwapNote | null } | null {
  const food = data.foods[key];
  if (!blockReason(food, input) && reachable(key, food, input)) return { foods: [key], swap: null };
  const swap = data.swaps[key];
  for (const option of swap?.options ?? []) {
    if (
      option.every((k) => !blockReason(data.foods[k], input) && reachable(k, data.foods[k], input))
    ) {
      return { foods: option, swap: { from: key, to: option, why: swap!.why } };
    }
  }
  return null;
}

/** A recipe adapted to the child, after gate 2 and swaps; null when it no longer works. */
export function prepareRecipe(
  recipe: Recipe,
  input: NutritionInput,
  data: Dataset = defaultDataset,
): PlannedItem | null {
  const used: FoodKey[] = [];
  const notes: SwapNote[] = [];
  for (const key of recipe.ingredients) {
    const resolved = resolveFood(key, input, data);
    if (!resolved) continue;
    for (const k of resolved.foods) if (!used.includes(k)) used.push(k);
    if (resolved.swap) notes.push(resolved.swap);
  }
  // Family-pot extras: salt only from 12 months and only a pinch; never added sugar or honey.
  for (const key of recipe.extras ?? []) {
    const food = data.foods[key];
    if (
      blockReason(food, input) ||
      food.under12Blocked === "sugar" ||
      food.under12Blocked === "honey"
    )
      continue;
    if (!used.includes(key)) used.push(key);
  }
  const groups = [
    ...new Set(used.map((k) => data.foods[k].group).filter((g): g is FoodGroup => g !== null)),
  ];
  const minGroups = recipe.use === "meal" ? 2 : 1;
  if (groups.length < minGroups) return null;
  return {
    recipeId: recipe.id,
    name: recipe.name,
    use: recipe.use,
    foods: used,
    groups,
    swaps: notes,
    steps: recipe.steps,
  };
}

function pickFor(
  day: number,
  slotIndex: number,
  pool: PlannedItem[],
  dayGroups: Set<FoodGroup>,
  weekGroups: Set<FoodGroup>,
  usedCount: Map<string, number>,
  usedToday: Set<string>,
  pantry: FoodKey[],
): PlannedItem | null {
  let best: PlannedItem | null = null;
  let bestScore = -Infinity;
  pool.forEach((item, i) => {
    if (usedToday.has(item.recipeId) && pool.length > 1) return;
    const newToday = item.groups.filter((g) => !dayGroups.has(g)).length;
    const newWeek = item.groups.filter((g) => !weekGroups.has(g)).length;
    const pantryHits = item.foods.filter((f) => pantry.includes(f)).length;
    const repeats = usedCount.get(item.recipeId) ?? 0;
    // Rotation term keeps the week varied and is the only tie-breaker: fully deterministic.
    const rotation = ((i + day * 3 + slotIndex) % pool.length) / pool.length;
    const score = newToday * 10 + newWeek * 4 + pantryHits * 2 - repeats * 7 + rotation;
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  });
  return best;
}

export function buildWeek(input: NutritionInput, rule: BandRule, data: Dataset = defaultDataset) {
  const prepared = data.recipes
    .map((r) => prepareRecipe(r, input, data))
    .filter((p): p is PlannedItem => p !== null);
  const meals = prepared.filter((p) => p.use === "meal");
  const snacks = prepared.filter((p) => p.use === "snack");
  const breastfed = input.breastfeeding_status !== "none";
  const weekGroups = new Set<FoodGroup>(breastfed ? ["breast_milk"] : []);
  const usedCount = new Map<string, number>();
  const days: DayPlan[] = [];
  for (let day = 0; day < 7; day++) {
    const dayGroups = new Set<FoodGroup>(breastfed ? ["breast_milk"] : []);
    const usedToday = new Set<string>();
    const entries: SlotEntry[] = slots.map((slot, slotIndex) => {
      const use = rule.slots[slot];
      if (use === "breastfeed") return { slot, use, item: null };
      const item = pickFor(
        day,
        slotIndex,
        use === "meal" ? meals : snacks.length ? snacks : meals,
        dayGroups,
        weekGroups,
        usedCount,
        usedToday,
        input.pantry_items,
      );
      if (item) {
        item.groups.forEach((g) => {
          dayGroups.add(g);
          weekGroups.add(g);
        });
        usedToday.add(item.recipeId);
        usedCount.set(item.recipeId, (usedCount.get(item.recipeId) ?? 0) + 1);
      }
      return { slot, use, item };
    });
    days.push({ day, entries, groups: foodGroups.filter((g) => dayGroups.has(g)) });
  }
  return { days, weekGroups: foodGroups.filter((g) => weekGroups.has(g)) };
}

export function shoppingList(
  days: DayPlan[],
  input: NutritionInput,
  data: Dataset = defaultDataset,
): ShoppingGroup[] {
  const counts = new Map<FoodKey, number>();
  for (const d of days)
    for (const e of d.entries)
      for (const f of e.item?.foods ?? []) counts.set(f, (counts.get(f) ?? 0) + 1);
  return shopCategories
    .map((category) => ({
      category,
      items: [...counts.entries()]
        .filter(([k]) => data.foods[k].shop === category)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([food, timesUsed]) => ({
          food,
          name: data.foods[food].name,
          timesUsed,
          atHome: input.pantry_items.includes(food),
        })),
    }))
    .filter((g) => g.items.length > 0);
}

export function prepPlaybook(days: DayPlan[], input: NutritionInput): PrepPlaybook {
  const used = new Set<FoodKey>();
  for (const d of days) for (const e of d.entries) for (const f of e.item?.foods ?? []) used.add(f);
  const relevant = (s: PrepStep) => s.uses.some((u) => used.has(u));
  const steps = [
    ...(input.has_fridge ? prepWithFridge.filter(relevant) : []),
    ...prepNoFridge.filter(relevant),
  ];
  return {
    hasFridge: input.has_fridge,
    steps,
    rules: [...(input.has_fridge ? prepRules.fridge : []), ...prepRules.always],
  };
}

// ---------- Gate 4: clinical red flags ----------

export function gateRedFlags(flags: RedFlag[] | undefined): RedFlag[] {
  return [...new Set(flags ?? [])];
}

// ---------- The planner ----------

export function planNutrition(
  input: NutritionInput,
  data: Dataset = defaultDataset,
): NutritionResult {
  const urgent = gateRedFlags(input.red_flags);
  const { band, rule } = gateAge(input.age_months);
  if (band === "0-6m")
    return {
      kind: "exclusive_breastfeeding",
      band,
      rule,
      urgent,
      guidance: exclusiveBreastfeedingGuidance,
    };

  const { days, weekGroups } = buildWeek(input, rule, data);
  const daysMeetingTarget = days.filter((d) => d.groups.length >= DIVERSITY_TARGET).length;
  const swapNotes: SwapNote[] = [];
  for (const d of days)
    for (const e of d.entries)
      for (const s of e.item?.swaps ?? [])
        if (!swapNotes.some((n) => n.from === s.from && n.to.join() === s.to.join()))
          swapNotes.push(s);

  const notes: Copy[] = [rule.frequency, rule.portion, rule.texture];
  if (input.breastfeeding_status !== "none" && input.age_months < 24)
    notes.push({
      en: "Keep breastfeeding on demand alongside these meals.",
      sw: "Endelea kunyonyesha kila anapohitaji pamoja na milo hii.",
    });
  if (input.breastfeeding_status === "none" && input.age_months < 24)
    notes.push({
      en: "Not breastfed: add 1–2 milk feeds a day from a clean cup, and 1–2 extra meals. Ask a health worker which milk is right.",
      sw: "Hanyonyi: ongeza maziwa mara 1–2 kwa siku kwa kikombe safi, na milo 1–2 ya ziada. Muulize mhudumu wa afya maziwa yanayofaa.",
    });
  if (input.age_months < 12)
    notes.push({
      en: "No honey, salt or sugar before 12 months.",
      sw: "Hakuna asali, chumvi wala sukari kabla ya miezi 12.",
    });
  notes.push({
    en: "No whole nuts, whole seeds or hard raw pieces before 5 years: grind or cook them soft.",
    sw: "Hakuna karanga nzima, mbegu nzima wala vipande vigumu vibichi kabla ya miaka 5: visage au vipike hadi vilainike.",
  });
  if (weekGroups.length < DIVERSITY_TARGET)
    notes.push({
      en: "This week reaches fewer than 5 food groups with these limits. A health worker can suggest more foods.",
      sw: "Wiki hii inafikia makundi ya vyakula chini ya 5 kwa vikwazo hivi. Mhudumu wa afya anaweza kupendekeza vyakula zaidi.",
    });

  return {
    kind: "timetable",
    band,
    rule,
    urgent,
    days,
    diversity: {
      groups: weekGroups,
      score: weekGroups.length,
      target: DIVERSITY_TARGET,
      met: weekGroups.length >= DIVERSITY_TARGET,
      daysMeetingTarget,
    },
    shopping: shoppingList(days, input, data),
    swapNotes,
    prep: prepPlaybook(days, input),
    notes,
  };
}
