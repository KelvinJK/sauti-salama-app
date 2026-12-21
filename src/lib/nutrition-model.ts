import { z } from "zod";
import { foodKeys, type FoodKey } from "./nutrition-data";
import type { Json } from "@/integrations/supabase/types";
import { planNutrition, type NutritionInput, type NutritionResult } from "./nutrition-engine";

// Shared by the planner form, the guest vault and the server functions.
export const nutritionIntakeSchema = z.object({
  age_months: z.number().int().min(0).max(71),
  breastfeeding_status: z.enum(["exclusive", "partial", "none"]),
  allergies: z.array(z.enum(["peanut", "sesame", "fish", "egg", "milk", "soy", "wheat"])).max(12),
  budget_tier: z.enum(["low", "moderate", "flexible"]),
  region: z.enum(["dar_coastal", "lake", "northern", "southern", "central"]),
  has_fridge: z.boolean(),
  pantry_items: z.array(z.enum(foodKeys as [FoodKey, ...FoodKey[]])).max(40),
});
export type NutritionIntake = NutritionInput;

export const saveNutritionSchema = z.object({
  profile_id: z.string().uuid().nullable(),
  child_record_id: z.string().uuid().nullable(),
  language: z.enum(["en", "sw"]),
  week_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  intake: nutritionIntakeSchema,
});
export type SaveNutritionInput = z.infer<typeof saveNutritionSchema>;

export type SavedNutritionProfile = NutritionIntake & {
  id: string;
  child_record_id: string | null;
  updated_at: string;
};
export type SavedTimetable = {
  id: string;
  profile_id: string;
  week_start: string;
  age_band: string;
  language: "en" | "sw";
  plan_json: Json;
  shopping_list_json: Json;
  prep_ahead_json: Json;
  diversity_score: number;
  created_at: string;
};
export type SavedNutrition = {
  profile: SavedNutritionProfile | null;
  timetable: SavedTimetable | null;
};

/** Row payload for a generated week. Red flags are never stored: they are for the moment only. */
export function timetableColumns(intake: NutritionIntake): {
  result: NutritionResult;
  plan_json: Json;
  shopping_list_json: Json;
  prep_ahead_json: Json;
  diversity_score: number;
  age_band: string;
} {
  const result = planNutrition({ ...intake, red_flags: [] });
  if (result.kind === "exclusive_breastfeeding") {
    return {
      result,
      age_band: result.band,
      plan_json: { kind: result.kind, guidance: result.guidance } as unknown as Json,
      shopping_list_json: [],
      prep_ahead_json: {},
      diversity_score: 0,
    };
  }
  return {
    result,
    age_band: result.band,
    plan_json: {
      kind: result.kind,
      days: result.days,
      notes: result.notes,
      diversity: result.diversity,
    } as unknown as Json,
    shopping_list_json: { groups: result.shopping, swaps: result.swapNotes } as unknown as Json,
    prep_ahead_json: result.prep as unknown as Json,
    diversity_score: result.diversity.score,
  };
}

/** Monday of the current week, as YYYY-MM-DD in local time. */
export function weekStart(today = new Date()): string {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Whole months from a YYYY-MM-DD birth date to today. */
export function ageInMonths(birthDate: string, today = new Date()): number {
  const [y, m, d] = birthDate.split("-").map(Number) as [number, number, number];
  let months = (today.getFullYear() - y) * 12 + (today.getMonth() + 1 - m);
  if (today.getDate() < d) months -= 1;
  return Math.max(0, months);
}
