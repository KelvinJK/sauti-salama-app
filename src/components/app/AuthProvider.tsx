import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { consumeOAuthFragment, getSession, subscribeSession, type SessionUser } from '@/lib/api-session';

type AuthState = { user: SessionUser | null; accessToken: string; loading: boolean };
const AuthContext = createContext<AuthState>({ user: null, accessToken: '', loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, accessToken: '', loading: true });
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useRef<string | null>(null);

  useEffect(() => {
    // Session storage is browser-only, so the server render stays "loading" until here.
    consumeOAuthFragment();
    const sync = () => {
      const session = getSession();
      const nextId = session?.user.id ?? null;
      const changedUser = nextId !== userId.current;
      const signedOut = userId.current !== null && nextId === null;
      userId.current = nextId;
      setState({ user: session?.user ?? null, accessToken: session?.accessToken ?? '', loading: false });
      if (!changedUser) return; // token refresh only
      if (signedOut) { void queryClient.cancelQueries(); queryClient.clear(); }
      void router.invalidate();
      if (!signedOut) void queryClient.invalidateQueries();
    };
    sync();
    return subscribeSession(sync);
  }, [router, queryClient]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export const useAppAuth = () => useContext(AuthContext);
