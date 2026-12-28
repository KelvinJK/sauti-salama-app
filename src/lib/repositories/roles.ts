import type { Db } from "./db";

/** Staff roles from the protected user_roles table (owner-read policy), never from user-editable metadata. */
export const rolesRepo = {
  async rolesOf(db: Db, userId: string): Promise<Set<string>> {
    const { data, error } = await db.from("user_roles").select("role").eq("user_id", userId);
    if (error) throw error;
    return new Set((data ?? []).map((r) => r.role));
  },
};
