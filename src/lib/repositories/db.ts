import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";

/**
 * The data boundary. Every read and write of the app's database goes through the modules in this
 * folder; pages, components and server functions never talk to the Supabase client directly.
 * Moving to self-hosted Supabase or another Postgres API means changing this folder only.
 */
export type Db = SupabaseClient<Database>;

/** The browser's client: the signed-in user's session, so row-level security applies. */
export const browserDb: Db = supabase;

type AuthClient = typeof supabase.auth;

/**
 * Sign-in and session calls. Supabase Auth today; any replacement must offer the same calls.
 * Resolved on first use, like the client itself, so importing this module never needs configuration.
 */
export const authClient: AuthClient = new Proxy({} as AuthClient, {
  get(_target, prop) {
    const auth = supabase.auth;
    const value: unknown = Reflect.get(auth, prop, auth);
    return typeof value === "function" ? value.bind(auth) : value;
  },
});
