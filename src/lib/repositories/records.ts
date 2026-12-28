import type { Json, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { ACCOUNT_EXPORT_TABLES, PROFILE_TABLE } from "../account-export";
import type { Db } from "./db";

/** Private health records, the profile and the account export. Called by server functions with the user's client. */
export const recordsRepo = {
  async readProfile(db: Db, userId: string) {
    return db.from("profiles").select("*").eq("id", userId).single();
  },
  async readTermsAcceptedAt(db: Db, userId: string) {
    return db.from("profiles").select("terms_accepted_at").eq("id", userId).single();
  },
  async updateProfile(db: Db, userId: string, values: TablesUpdate<"profiles">) {
    return db.from("profiles").update(values).eq("id", userId).select().single();
  },
  async listByKind(db: Db, userId: string, kind: string, limit = 200) {
    return db
      .from("health_records")
      .select("*")
      .eq("user_id", userId)
      .eq("kind", kind)
      .order("record_date", { ascending: false })
      .limit(limit);
  },
  /** True when the record exists, belongs to the user and is a child profile. */
  async ownsChild(db: Db, userId: string, id: string): Promise<boolean> {
    const { data } = await db
      .from("health_records")
      .select("id")
      .eq("id", id)
      .eq("user_id", userId)
      .eq("kind", "child")
      .maybeSingle();
    return Boolean(data);
  },
  async insert(db: Db, userId: string, values: Omit<TablesInsert<"health_records">, "user_id">) {
    return db
      .from("health_records")
      .insert({ ...values, user_id: userId })
      .select()
      .single();
  },
  async remove(db: Db, userId: string, id: string) {
    return db.from("health_records").delete().eq("id", id).eq("user_id", userId);
  },
  /** Everything the user owns, table by table. Row-level security limits every read to their own rows. */
  async exportAll(db: Db, userId: string): Promise<{ [key: string]: Json }> {
    const { data: profile, error: pError } = await db
      .from(PROFILE_TABLE)
      .select("*")
      .eq("id", userId)
      .single();
    if (pError) throw pError;
    const out: Record<string, Json[]> = {};
    for (const { table, key, order } of ACCOUNT_EXPORT_TABLES) {
      const rows: Json[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await db
          .from(table)
          .select("*")
          .eq("user_id", userId)
          .order(order)
          .range(offset, offset + 999);
        if (error) throw error;
        rows.push(...(data as unknown as Json[]));
        if (data.length < 1000) break;
      }
      out[key] = rows;
    }
    return { profile: profile as unknown as Json, ...out };
  },
};
