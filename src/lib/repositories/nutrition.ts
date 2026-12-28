import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import type { Db } from "./db";

/** Child meal planner profiles and weekly timetables. Called by server functions with the user's client. */
export const nutritionRepo = {
  async latestProfile(db: Db, userId: string) {
    return db
      .from("child_nutrition_profiles")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
  },
  async latestTimetable(db: Db, userId: string, profileId: string) {
    return db
      .from("weekly_timetables")
      .select("*")
      .eq("user_id", userId)
      .eq("profile_id", profileId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
  },
  async profileIdForChild(db: Db, userId: string, childRecordId: string): Promise<string | null> {
    const { data } = await db
      .from("child_nutrition_profiles")
      .select("id")
      .eq("user_id", userId)
      .eq("child_record_id", childRecordId)
      .maybeSingle();
    return data?.id ?? null;
  },
  async updateProfile(
    db: Db,
    userId: string,
    id: string,
    values: TablesUpdate<"child_nutrition_profiles">,
  ) {
    return db
      .from("child_nutrition_profiles")
      .update(values)
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();
  },
  async insertProfile(
    db: Db,
    userId: string,
    values: Omit<TablesInsert<"child_nutrition_profiles">, "user_id">,
  ) {
    return db
      .from("child_nutrition_profiles")
      .insert({ ...values, user_id: userId })
      .select()
      .single();
  },
  async insertTimetable(
    db: Db,
    userId: string,
    values: Omit<TablesInsert<"weekly_timetables">, "user_id">,
  ) {
    return db
      .from("weekly_timetables")
      .insert({ ...values, user_id: userId })
      .select()
      .single();
  },
};
