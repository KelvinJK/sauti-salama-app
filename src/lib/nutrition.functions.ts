import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  nutritionIntakeSchema,
  saveNutritionSchema,
  timetableColumns,
  type SavedNutrition,
  type SavedNutritionProfile,
  type SavedTimetable,
} from "./nutrition-model";

function toProfile(row: Record<string, unknown>): SavedNutritionProfile {
  const intake = nutritionIntakeSchema.parse(row);
  return {
    ...intake,
    id: String(row["id"]),
    child_record_id: (row["child_record_id"] as string | null) ?? null,
    updated_at: String(row["updated_at"]),
  } as SavedNutritionProfile;
}

/** The most recently used planner profile and its latest week. RLS limits both to the caller. */
export const readNutrition = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SavedNutrition> => {
    const { data: profile, error } = await context.supabase
      .from("child_nutrition_profiles")
      .select("*")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error("Could not load your meal plan. Please try again.");
    if (!profile) return { profile: null, timetable: null };
    const { data: timetable } = await context.supabase
      .from("weekly_timetables")
      .select("*")
      .eq("user_id", context.userId)
      .eq("profile_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return { profile: toProfile(profile), timetable: (timetable as SavedTimetable | null) ?? null };
  });

/** Saves the intake and stores a week generated on the server, never a plan sent by the client. */
export const saveNutrition = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => saveNutritionSchema.parse(input))
  .handler(async ({ data, context }): Promise<SavedNutrition> => {
    const { supabase, userId } = context;
    if (data.child_record_id) {
      const { data: child } = await supabase
        .from("health_records")
        .select("id")
        .eq("id", data.child_record_id)
        .eq("user_id", userId)
        .eq("kind", "child")
        .maybeSingle();
      if (!child) throw new Error("Child profile not found.");
    }
    const columns = {
      ...data.intake,
      child_record_id: data.child_record_id,
      updated_at: new Date().toISOString(),
    };
    let profileId = data.profile_id;
    if (!profileId && data.child_record_id) {
      const { data: existing } = await supabase
        .from("child_nutrition_profiles")
        .select("id")
        .eq("user_id", userId)
        .eq("child_record_id", data.child_record_id)
        .maybeSingle();
      profileId = existing?.id ?? null;
    }
    const saved = profileId
      ? await supabase
          .from("child_nutrition_profiles")
          .update(columns)
          .eq("id", profileId)
          .eq("user_id", userId)
          .select()
          .single()
      : await supabase
          .from("child_nutrition_profiles")
          .insert({ ...columns, user_id: userId })
          .select()
          .single();
    if (saved.error || !saved.data)
      throw new Error("Your meal plan was not saved. Complete adult registration and try again.");

    const { result: _result, ...week } = timetableColumns(data.intake);
    const { data: timetable, error } = await supabase
      .from("weekly_timetables")
      .insert({
        user_id: userId,
        profile_id: saved.data.id,
        week_start: data.week_start,
        language: data.language,
        age_band: week.age_band,
        diversity_score: week.diversity_score,
        plan_json: week.plan_json,
        shopping_list_json: week.shopping_list_json,
        prep_ahead_json: week.prep_ahead_json,
      })
      .select()
      .single();
    if (error) throw new Error("Your meal plan was not saved. Please try again.");
    return { profile: toProfile(saved.data), timetable: timetable as SavedTimetable };
  });
