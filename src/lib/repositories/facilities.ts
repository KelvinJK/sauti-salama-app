import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { SHOW_EXAMPLE_FACILITIES } from "../feature-flags";
import { browserDb, type Db } from "./db";

/** The care directory. Public reads use the browser client; writes are admin-only by row-level security. */
export const facilitiesRepo = {
  /** Listed facilities, by district then name. Labelled example facilities are left out unless switched on. */
  async listPublic(db: Db = browserDb) {
    let q = db.from("facilities").select("*").order("district").order("name");
    if (!SHOW_EXAMPLE_FACILITIES) q = q.eq("is_example", false);
    const { data, error } = await q;
    if (error) throw error;
    return data;
  },
  /** Every facility, newest first, for the admin page. */
  async listAll(db: Db = browserDb) {
    const { data, error } = await db
      .from("facilities")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
  async insert(values: TablesInsert<"facilities">, db: Db = browserDb) {
    const { error } = await db.from("facilities").insert(values);
    if (error) throw error;
  },
  async update(id: string, values: TablesUpdate<"facilities">, db: Db = browserDb) {
    const { error } = await db.from("facilities").update(values).eq("id", id);
    if (error) throw error;
  },
  async remove(id: string, db: Db = browserDb) {
    const { error } = await db.from("facilities").delete().eq("id", id);
    if (error) throw error;
  },
};
