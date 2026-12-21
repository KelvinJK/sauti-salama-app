import { describe, expect, it } from "vitest";
import {
  blockReason,
  gateAge,
  planNutrition,
  prepareRecipe,
  resolveFood,
  type NutritionInput,
} from "@/lib/nutrition-engine";
import { foods, foodGroups, nutritionReview, recipes, type Recipe } from "@/lib/nutrition-data";
import { isPublishable } from "@/lib/content";

const base: NutritionInput = {
  age_months: 9,
  breastfeeding_status: "partial",
  allergies: [],
  budget_tier: "low",
  region: "lake",
  has_fridge: false,
  pantry_items: [],
};

function allFoods(result: ReturnType<typeof planNutrition>) {
  if (result.kind !== "timetable") return [];
  return result.days.flatMap((d) => d.entries.flatMap((e) => e.item?.foods ?? []));
}

describe("Gate 1: age and texture", () => {
  it("gives exclusive breastfeeding guidance, not meals, under 6 months", () => {
    const r = planNutrition({ ...base, age_months: 4 });
    expect(r.kind).toBe("exclusive_breastfeeding");
    expect(r.band).toBe("0-6m");
    expect(r.rule.slots.lunch).toBe("breastfeed");
  });

  it.each([
    [6, "6-8m", /mashed or pureed/],
    [8, "6-8m", /mashed or pureed/],
    [9, "9-11m", /Finely chopped/],
    [11, "9-11m", /Finely chopped/],
    [12, "12-23m", /family pot/],
    [23, "12-23m", /family pot/],
    [24, "2-5y", /Family foods/],
    [59, "2-5y", /Family foods/],
  ])("%i months → %s with the right texture", (months, band, texture) => {
    const { band: b, rule } = gateAge(months);
    expect(b).toBe(band);
    expect(rule.texture.en).toMatch(texture);
  });

  it("keeps mid-morning and afternoon as breastfeeds for 6–8 months, snacks from 9 months", () => {
    const young = planNutrition({ ...base, age_months: 7 });
    const older = planNutrition({ ...base, age_months: 10 });
    if (young.kind !== "timetable" || older.kind !== "timetable")
      throw new Error("expected timetables");
    const mid = (r: typeof young) => r.days[0]!.entries.find((e) => e.slot === "mid_morning")!;
    expect(mid(young).use).toBe("breastfeed");
    expect(mid(young).item).toBeNull();
    expect(mid(older).use).toBe("snack");
    expect(mid(older).item).not.toBeNull();
  });
});

describe("Gate 2: hard safety blocker", () => {
  it("never puts honey, salt or sugar in any plan under 12 months", () => {
    for (const months of [6, 7, 9, 11]) {
      for (const budget_tier of ["low", "moderate", "flexible"] as const) {
        const used = allFoods(planNutrition({ ...base, age_months: months, budget_tier }));
        expect(used).not.toContain("asali");
        expect(used).not.toContain("chumvi");
        expect(used).not.toContain("sukari");
      }
    }
  });

  it("allows a pinch of iodised salt from the family pot from 12 months, but never sugar or honey", () => {
    const used = allFoods(planNutrition({ ...base, age_months: 18, budget_tier: "flexible" }));
    expect(used).toContain("chumvi");
    expect(used).not.toContain("sukari");
    expect(used).not.toContain("asali");
  });

  it("blocks honey, salt and sugar for babies even when a recipe lists them as ingredients", () => {
    const risky: Recipe = {
      id: "risky",
      name: { en: "x", sw: "x" },
      use: "meal",
      ingredients: ["unga_lishe", "asali", "sukari", "chumvi", "maharage"],
      steps: { en: [], sw: [] },
    };
    const item = prepareRecipe(
      risky,
      { ...base, age_months: 8 },
      { foods, recipes: [risky], swaps: {} },
    );
    expect(item?.foods).toEqual(["unga_lishe", "maharage"]);
  });

  it("turns whole nuts and hard raw pieces into a safe form, at every age under 5", () => {
    for (const months of [6, 12, 24, 59]) {
      expect(blockReason(foods.karanga_nzima, { age_months: months, allergies: [] })).toBe(
        "choking",
      );
      expect(resolveFood("karanga_nzima", { ...base, age_months: months })?.foods).toEqual([
        "unga_karanga",
      ]);
      expect(
        resolveFood("karoti_mbichi", {
          ...base,
          age_months: months,
          budget_tier: "flexible",
          region: "northern",
        })?.foods,
      ).toEqual(["karoti"]);
    }
  });

  it("excludes every declared allergen from the whole week", () => {
    const r = planNutrition({
      ...base,
      age_months: 14,
      allergies: ["peanut", "fish", "egg", "milk"],
      budget_tier: "flexible",
      region: "northern",
    });
    for (const k of allFoods(r)) {
      const a = (foods[k] as { allergens?: string[] }).allergens ?? [];
      expect(a.filter((x) => ["peanut", "fish", "egg", "milk"].includes(x))).toEqual([]);
    }
  });

  it("swaps an allergen for a nutrient equivalent rather than just dropping it", () => {
    const r = resolveFood("unga_karanga", { ...base, allergies: ["peanut"] });
    expect(r?.foods).toEqual(["unga_mbegu_maboga"]);
    expect(r?.swap?.from).toBe("unga_karanga");
  });
});

describe("Gate 3: dietary diversity and budget swaps", () => {
  it("builds 7 days with 5 slots each", () => {
    const r = planNutrition(base);
    if (r.kind !== "timetable") throw new Error("expected a timetable");
    expect(r.days).toHaveLength(7);
    for (const d of r.days)
      expect(d.entries.map((e) => e.slot)).toEqual([
        "morning",
        "mid_morning",
        "lunch",
        "afternoon",
        "dinner",
      ]);
  });

  it.each(["dar_coastal", "lake", "northern", "southern", "central"] as const)(
    "reaches at least 5 of 8 WHO food groups on a low budget in %s",
    (region) => {
      for (const months of [6, 9, 12, 30]) {
        const r = planNutrition({ ...base, region, age_months: months, budget_tier: "low" });
        if (r.kind !== "timetable") throw new Error("expected a timetable");
        expect(r.diversity.score).toBeGreaterThanOrEqual(5);
        expect(r.diversity.met).toBe(true);
      }
    },
  );

  it("reaches 5 groups even without breast milk", () => {
    const r = planNutrition({ ...base, age_months: 15, breastfeeding_status: "none" });
    if (r.kind !== "timetable") throw new Error("expected a timetable");
    expect(r.diversity.groups).not.toContain("breast_milk");
    expect(r.diversity.score).toBeGreaterThanOrEqual(5);
  });

  it("keeps a low budget to cheapest foods, swapping chicken for dagaa, beans and a vitamin C fruit", () => {
    const r = planNutrition({ ...base, age_months: 12, budget_tier: "low" });
    if (r.kind !== "timetable") throw new Error("expected a timetable");
    for (const k of allFoods(r)) expect(foods[k].cost).toBe(1);
    const chicken = resolveFood("kuku", { ...base, budget_tier: "low" });
    expect(chicken?.foods).toEqual(["unga_dagaa", "maharage", "pera"]);
  });

  it("uses a pantry food even when it is above budget or out of region", () => {
    expect(
      resolveFood("kuku", { ...base, budget_tier: "low", pantry_items: ["kuku"] })?.foods,
    ).toEqual(["kuku"]);
    expect(
      resolveFood("maziwa", { ...base, region: "dar_coastal", budget_tier: "flexible" })?.foods,
    ).not.toEqual(["maziwa"]);
    expect(
      resolveFood("maziwa", {
        ...base,
        region: "dar_coastal",
        budget_tier: "flexible",
        pantry_items: ["maziwa"],
      })?.foods,
    ).toEqual(["maziwa"]);
  });

  it("is deterministic", () => {
    expect(planNutrition(base)).toEqual(planNutrition(base));
  });

  it("builds a shopping list by market section and marks what is already at home", () => {
    const r = planNutrition({ ...base, pantry_items: ["maharage"] });
    if (r.kind !== "timetable") throw new Error("expected a timetable");
    const cats = r.shopping.map((g) => g.category);
    expect(
      cats.every((c) =>
        ["dry_staples", "proteins", "greens_vegetables", "fruits", "fats"].includes(c),
      ),
    ).toBe(true);
    const beans = r.shopping.flatMap((g) => g.items).find((i) => i.food === "maharage");
    expect(beans?.atHome).toBe(true);
  });

  it("gives no-fridge prep (roasted flours) without a fridge, and adds pre-boiled beans with one", () => {
    const noFridge = planNutrition({ ...base, has_fridge: false });
    const fridge = planNutrition({ ...base, has_fridge: true });
    if (noFridge.kind !== "timetable" || fridge.kind !== "timetable")
      throw new Error("expected timetables");
    const ids = (r: typeof noFridge) => r.prep.steps.map((s) => s.id);
    expect(ids(noFridge)).toContain("dagaa");
    expect(ids(noFridge)).not.toContain("beans");
    expect(ids(fridge)).toContain("beans");
    expect(fridge.prep.rules.some((r) => /Reheat/.test(r.en))).toBe(true);
    expect(noFridge.prep.rules.some((r) => /Reheat/.test(r.en))).toBe(false);
  });

  it("leaves allergen prep steps out", () => {
    const r = planNutrition({ ...base, allergies: ["peanut"] });
    if (r.kind !== "timetable") throw new Error("expected a timetable");
    expect(r.prep.steps.map((s) => s.id)).not.toContain("karanga");
  });
});

describe("Gate 4: clinical red flags", () => {
  it("raises no alarm without flags", () => {
    expect(planNutrition(base).urgent).toEqual([]);
  });

  it.each(["severe_wasting", "bilateral_oedema", "refusing_feeds", "severe_illness"] as const)(
    "escalates %s",
    (flag) => {
      expect(planNutrition({ ...base, red_flags: [flag] }).urgent).toEqual([flag]);
    },
  );

  it("escalates for babies under 6 months too", () => {
    expect(planNutrition({ ...base, age_months: 3, red_flags: ["refusing_feeds"] }).urgent).toEqual(
      ["refusing_feeds"],
    );
  });
});

describe("dataset", () => {
  it("has 12 bilingual meal recipes covering all 8 food groups with breast milk", () => {
    const meals = recipes.filter((r) => r.use === "meal");
    expect(meals).toHaveLength(12);
    for (const r of recipes) {
      expect(r.name.en && r.name.sw).toBeTruthy();
      expect(r.steps.en).toHaveLength(r.steps.sw.length);
    }
    const groups = new Set(recipes.flatMap((r) => r.ingredients.map((k) => foods[k].group)));
    for (const g of foodGroups.filter((g) => g !== "breast_milk")) expect(groups).toContain(g);
  });

  it("is marked draft, so ReviewNotice never claims it was clinically reviewed", () => {
    expect(nutritionReview.review_status).toBe("draft");
    expect(isPublishable(nutritionReview)).toBe(false);
  });
});
