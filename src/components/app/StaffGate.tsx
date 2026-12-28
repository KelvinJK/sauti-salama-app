import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAppAuth } from "@/components/app/AuthProvider";
import { useAppText } from "@/lib/app-copy";
import { myStaffRoles } from "@/lib/admin.functions";

export type StaffRoles = { admin: boolean; clinician: boolean };

/** The signed-in user's staff roles, read from the protected user_roles table. */
export function useStaffRoles() {
  const { user } = useAppAuth();
  const read = useServerFn(myStaffRoles);
  return useQuery({
    queryKey: ["staff-roles", user?.id],
    enabled: Boolean(user),
    queryFn: () => read(),
    staleTime: 5 * 60_000,
  });
}

/**
 * Shows its children only to staff with one of the allowed roles. The page is a convenience: the
 * database's row-level security is what actually enforces who can read and write.
 */
export function StaffGate({
  allow,
  children,
}: {
  allow: (roles: StaffRoles) => boolean;
  children: (roles: StaffRoles) => ReactNode;
}) {
  const text = useAppText();
  const { user, loading } = useAppAuth();
  const roles = useStaffRoles();

  if (loading || (user && roles.isLoading)) {
    return (
      <p role="status" className="text-muted-foreground">
        {text("Checking access…", "Inakagua ruhusa…")}
      </p>
    );
  }
  if (!user) {
    return (
      <div className="max-w-xl rounded-2xl border bg-card p-5">
        <p className="text-base">
          {text(
            "Sign in with a staff account to continue.",
            "Ingia kwa akaunti ya mtumishi ili kuendelea.",
          )}
        </p>
        <Link
          to="/auth"
          className="mt-4 inline-flex min-h-11 items-center font-semibold text-primary underline"
        >
          {text("Sign in", "Ingia")}
        </Link>
      </div>
    );
  }
  if (roles.isError || !roles.data || !allow(roles.data)) {
    return (
      <div className="max-w-xl rounded-2xl border bg-card p-5" role="alert">
        <p className="text-base font-semibold">
          {text("This page is for the review team.", "Ukurasa huu ni wa timu ya ukaguzi.")}
        </p>
        <p className="mt-2 text-muted-foreground">
          {text(
            "Ask an administrator to give your account the clinician or admin role.",
            "Mwombe msimamizi aipe akaunti yako jukumu la mtaalamu wa afya au msimamizi.",
          )}
        </p>
      </div>
    );
  }
  return <>{children(roles.data)}</>;
}
