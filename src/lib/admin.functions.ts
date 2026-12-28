import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { rolesRepo } from './repositories';

const roles = ['admin', 'clinician', 'user'] as const;
type Role = (typeof roles)[number];

export const hasRole = createServerFn({ method: 'GET' })
  .inputValidator((input) => {
    const role = (input as { role?: string })?.role;
    if (!roles.includes(role as Role)) throw new Error('Unknown role.');
    return { role: role as Role };
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    try {
      return { allowed: (await rolesRepo.rolesOf(context.supabase, context.userId)).has(data.role) };
    } catch {
      throw new Error('Could not check permissions.');
    }
  });

/** The caller's staff roles, for showing staff pages in the menu. */
export const myStaffRoles = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    try {
      const held = await rolesRepo.rolesOf(context.supabase, context.userId);
      return { admin: held.has('admin'), clinician: held.has('clinician') };
    } catch {
      throw new Error('Could not check permissions.');
    }
  });
