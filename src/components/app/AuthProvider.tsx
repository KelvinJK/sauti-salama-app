import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
import { readProfile, saveProfile } from '@/lib/app.functions';
import { pendingRegistration } from '@/lib/auth-signup';

const AuthContext = createContext<{ user: User | null; loading: boolean }>({ user: null, loading: true });
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const queryClient = useQueryClient();
  useEffect(() => {
    let alive = true;
    let subscription: { unsubscribe: () => void } | undefined;
    try {
      const authListener = supabase.auth.onAuthStateChange((event, session) => {
        if (event !== 'SIGNED_IN' && event !== 'SIGNED_OUT' && event !== 'USER_UPDATED') return;
        setUser(session?.user ?? null);
        setLoading(false);
        if (event === 'SIGNED_OUT') { void queryClient.cancelQueries(); queryClient.clear(); }
        void router.invalidate();
        if (event !== 'SIGNED_OUT') void queryClient.invalidateQueries();
      });
      subscription = authListener.data.subscription;
      void supabase.auth.getUser()
        .then(({ data }) => { if (alive) { setUser(data.user); setLoading(false); } })
        .catch(() => { if (alive) { setUser(null); setLoading(false); } });
    } catch {
      if (alive) { setUser(null); setLoading(false); }
    }
    return () => { alive = false; subscription?.unsubscribe(); };
  }, [router, queryClient]);
  return <AuthContext.Provider value={{ user, loading }}><FinishRegistration user={user} />{children}</AuthContext.Provider>;
}

// Accounts made with the sign-up form already gave their date of birth and
// accepted the terms. Save that to the profile once the person is signed in, so
// they can use their private records straight away instead of being blocked.
function FinishRegistration({ user }: { user: User | null }) {
  const read = useServerFn(readProfile), save = useServerFn(saveProfile);
  const queryClient = useQueryClient();
  const userId = user?.id;
  useEffect(() => {
    if (!user || !userId) return;
    let alive = true;
    void (async () => {
      try {
        const profile = await read();
        const pending = pendingRegistration(user.user_metadata, user.email, profile);
        if (!pending || !alive) return;
        await save({ data: pending });
        if (alive) void queryClient.invalidateQueries({ queryKey: ['profile', userId] });
      } catch { /* The profile page still lets the person finish registration by hand. */ }
    })();
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  return null;
}
export const useAppAuth = () => useContext(AuthContext);