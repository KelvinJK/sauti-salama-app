// Signed-in account data from the Sauti Salama API (Prisma + PostgreSQL),
// exposing the snake_case fields the personal app pages expect.
import { z } from 'zod';
import { isAdult, profileSchema, recordKinds, recordSchema, type RecordKind } from './app-model';
import { apiRequest, fetchMyApiRoles } from './sauti-api';

type ApiProfile = {
  userId: string;
  displayName: string;
  language: string;
  birthDate: string | null;
  termsAcceptedAt: string | null;
  createdAt: string;
};

type ApiRecord = {
  id: string;
  userId: string;
  kind: RecordKind;
  recordDate: string;
  title: string;
  details: Record<string, unknown>;
  createdAt: string;
};

export type Profile = {
  id: string;
  display_name: string;
  language: 'en' | 'sw';
  birth_date: string | null;
  terms_accepted_at: string | null;
  created_at: string;
};

export type HealthRecord = {
  id: string;
  user_id: string;
  kind: RecordKind;
  record_date: string;
  title: string;
  details: Record<string, unknown>;
  created_at: string;
};

export function toProfile(p: ApiProfile): Profile {
  return {
    id: p.userId,
    display_name: p.displayName,
    language: p.language === 'sw' ? 'sw' : 'en',
    // The API stores birth dates at UTC midnight; the form wants YYYY-MM-DD.
    birth_date: p.birthDate ? p.birthDate.slice(0, 10) : null,
    terms_accepted_at: p.termsAcceptedAt,
    created_at: p.createdAt,
  };
}

export function toRecord(r: ApiRecord): HealthRecord {
  return {
    id: r.id,
    user_id: r.userId,
    kind: r.kind,
    record_date: r.recordDate,
    title: r.title,
    details: r.details,
    created_at: r.createdAt,
  };
}

export async function readProfile(): Promise<Profile> {
  return toProfile(await apiRequest<ApiProfile>('/profiles/me', { auth: true }));
}

export async function saveProfile({ data }: { data: z.input<typeof profileSchema> }): Promise<Profile> {
  const input = profileSchema.parse(data);
  if (!isAdult(input.birth_date)) throw new Error('Accounts are for adults aged 18 and older.');
  const profile = await apiRequest<ApiProfile>('/profiles/me', {
    auth: true,
    method: 'PATCH',
    body: JSON.stringify({
      displayName: input.display_name,
      language: input.language,
      birthDate: input.birth_date,
      acceptTerms: true,
    }),
  });
  return toProfile(profile);
}

export async function listRecords({ data }: { data: { kind: RecordKind } }): Promise<HealthRecord[]> {
  const kind = z.enum(recordKinds).parse(data.kind);
  const rows = await apiRequest<ApiRecord[]>(`/records?kind=${encodeURIComponent(kind)}`, { auth: true });
  return rows.map(toRecord);
}

export async function saveRecord({ data }: { data: z.input<typeof recordSchema> }): Promise<HealthRecord> {
  const input = recordSchema.parse(data);
  if (input.kind === 'growth' && (!input.details.child_id || !input.details.weight || !input.details.height)) {
    throw new Error('Choose a child and enter both measurements.');
  }
  const row = await apiRequest<ApiRecord>('/records', {
    auth: true,
    method: 'POST',
    body: JSON.stringify({
      kind: input.kind,
      recordDate: input.record_date,
      title: input.title,
      details: input.details,
    }),
  });
  return toRecord(row);
}

export async function deleteRecord({ data }: { data: { id: string } }): Promise<{ success: boolean }> {
  const id = z.string().uuid().parse(data.id);
  return apiRequest<{ success: boolean }>(`/records/${encodeURIComponent(id)}`, {
    auth: true,
    method: 'DELETE',
  });
}

export async function exportAccount() {
  const data = await apiRequest<{
    profile: ApiProfile;
    records: ApiRecord[];
    referrals: unknown[];
    exported_at: string;
  }>('/profiles/me/export', { auth: true });
  return {
    profile: toProfile(data.profile),
    records: data.records.map(toRecord),
    referrals: data.referrals,
    exported_at: data.exported_at,
  };
}

export async function deleteAccount({ data }: { data: { confirmation: 'DELETE' } }) {
  // The API deletes only the signed-in account; it never accepts a target user ID.
  return apiRequest<{ success: boolean }>('/profiles/me', {
    auth: true,
    method: 'DELETE',
    body: JSON.stringify({ confirmation: z.literal('DELETE').parse(data.confirmation) }),
  });
}

/** Roles come from the API's user role table, never from editable profile data. */
export async function hasRole(role: 'admin' | 'clinician' | 'user'): Promise<boolean> {
  const { roles } = await fetchMyApiRoles();
  return roles.includes(role);
}
