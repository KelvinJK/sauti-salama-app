import { isAdult } from "./app-model";
import type { Lang } from "./i18n";

// Details collected on the sign-up form. They travel with the account as user
// metadata so registration can be finished after the email is confirmed, even
// on another device or tab, without asking the person for them again.
export type SignupDetails = { birth_date: string; terms_accepted: true; language: Lang };

export function signupMetadata(birthDate: string, language: Lang): SignupDetails {
  return { birth_date: birthDate, terms_accepted: true, language };
}

type Profile =
  | { display_name?: string | null; birth_date?: string | null; terms_accepted_at?: string | null }
  | null
  | undefined;

export function profileIncomplete(profile: Profile) {
  return !profile?.birth_date || !profile?.terms_accepted_at;
}

// Returns the profile to save when an account was created with the sign-up form
// but its profile was never completed; otherwise null.
export function pendingRegistration(
  metadata: Record<string, unknown> | undefined,
  email: string | undefined,
  profile: Profile,
) {
  if (!profileIncomplete(profile)) return null;
  const birth = metadata?.["birth_date"];
  if (typeof birth !== "string" || !isAdult(birth) || metadata?.["terms_accepted"] !== true)
    return null;
  const language: Lang = metadata?.["language"] === "sw" ? "sw" : "en";
  const fallbackName = (email?.split("@")[0] ?? "").slice(0, 80) || "Sauti Salama";
  const display_name = profile?.display_name?.trim() || fallbackName;
  return { display_name, language, birth_date: birth, acceptTerms: true as const };
}

// Reads which sign-in methods the auth server has switched on, so the page never
// offers a button (such as Google) that can only fail.
export async function enabledProviders(
  supabaseUrl: string,
  key: string,
): Promise<Record<string, boolean>> {
  const response = await fetch(`${supabaseUrl.replace(/\/+$/, "")}/auth/v1/settings`, {
    headers: { apikey: key },
  });
  if (!response.ok) return {};
  const body = (await response.json()) as { external?: Record<string, boolean> };
  return body.external ?? {};
}
