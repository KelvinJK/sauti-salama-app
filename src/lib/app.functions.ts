import { createServerFn } from '@tanstack/react-start';
import type { Json } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { isAdult, profileSchema, recordSchema, recordKinds } from './app-model';
import { recordsRepo } from './repositories';
import { z } from 'zod';

export const readProfile = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await recordsRepo.readProfile(context.supabase, context.userId);
  if (error) throw new Error('Could not load your profile. Please try again.');
  return data;
});
export const saveProfile = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator((input) => profileSchema.parse(input)).handler(async ({ data, context }) => {
  if (!isAdult(data.birth_date)) throw new Error('Accounts are for adults aged 18 and older.');
  const { data: existing, error: readError } = await recordsRepo.readTermsAcceptedAt(context.supabase, context.userId);
  if (readError) throw new Error('Could not load your profile.');
  const { data: profile, error } = await recordsRepo.updateProfile(context.supabase, context.userId, { display_name: data.display_name, language: data.language, birth_date: data.birth_date, terms_accepted_at: existing.terms_accepted_at ?? new Date().toISOString() });
  if (error) throw new Error('Your profile was not saved. Please try again.');
  return profile;
});
export const listRecords = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).inputValidator((input) => z.object({ kind: z.enum(recordKinds) }).parse(input)).handler(async ({ data, context }) => {
  const { data: rows, error } = await recordsRepo.listByKind(context.supabase, context.userId, data.kind);
  if (error) throw new Error('Could not load your records. Please try again.');
  return rows;
});
export const saveRecord = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator((input) => recordSchema.parse(input)).handler(async ({ data, context }) => {
  if (data.kind === 'growth') {
    if (!data.details.child_id || !data.details.weight || !data.details.height) throw new Error('Choose a child and enter both measurements.');
    if (!(await recordsRepo.ownsChild(context.supabase, context.userId, data.details.child_id))) throw new Error('Child profile not found.');
  }
  const { data: row, error } = await recordsRepo.insert(context.supabase, context.userId, data);
  if (error) throw new Error('Your record was not saved. Please try again.');
  return row;
});
export const deleteRecord = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input)).handler(async ({ data, context }) => {
  const { error } = await recordsRepo.remove(context.supabase, context.userId, data.id);
  if (error) throw new Error('Your record was not deleted.');
  return { success: true };
});
export const exportAccount = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  try {
    const out = await recordsRepo.exportAll(context.supabase, context.userId);
    return { ...out, exported_at: new Date().toISOString() } as { [key: string]: Json };
  } catch {
    throw new Error('Your export could not be prepared.');
  }
});
export const deleteAccount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator((input) => z.object({ confirmation: z.literal('DELETE') }).parse(input)).handler(async ({ context }) => {
  // A verified user can delete only their own identity. Never accept a target user ID.
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
  if (error) throw new Error('Your account could not be deleted. Please try again.');
  return { success: true };
});
