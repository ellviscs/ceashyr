"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { dataProvider } from "@/services";
import type { SessionState, UserRole } from "@/types";

export interface UseSessionOptions {
  fallbackRole?: UserRole;
  overrideRole?: UserRole;
  redirectOnUnauth?: boolean;
}

export interface UseSessionResult {
  session: SessionState | null;
  role: UserRole;
  email: string | undefined;
  name: string | undefined;
  isLoading: boolean;
  refreshSession: () => Promise<SessionState | null>;
  switchRole: (nextRole: UserRole) => Promise<SessionState>;
  logout: () => Promise<void>;
}

/**
 * Hook bersama untuk membaca dan mengelola sesi pengguna terautentikasi.
 */
export function useSession(options: UseSessionOptions = {}): UseSessionResult {
  const {
    fallbackRole = "pengelola",
    overrideRole,
    redirectOnUnauth = true,
  } = options;
  const router = useRouter();
  const [session, setSession] = useState<SessionState | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const handleSessionLoaded = useCallback(
    (loaded: SessionState | null) => {
      setSession(loaded);
      setIsLoading(false);
      if (!loaded && redirectOnUnauth && typeof window !== "undefined") {
        const next = `${window.location.pathname}${window.location.search}`;
        router.replace(`/login?next=${encodeURIComponent(next)}`);
      }
    },
    [redirectOnUnauth, router]
  );

  const refreshSession = useCallback(async () => {
    const loaded = await dataProvider.auth.getSession();
    handleSessionLoaded(loaded);
    return loaded;
  }, [handleSessionLoaded]);

  useEffect(() => {
    let active = true;
    dataProvider.auth.getSession().then((loaded) => {
      if (!active) return;
      handleSessionLoaded(loaded);
    });
    return () => {
      active = false;
    };
  }, [handleSessionLoaded]);

  const switchRole = useCallback(async (nextRole: UserRole) => {
    const updated = await dataProvider.auth.switchRole(nextRole);
    setSession(updated);
    return updated;
  }, []);

  const logout = useCallback(async () => {
    await dataProvider.auth.logout();
    setSession(null);
    router.push("/login");
  }, [router]);

  const role: UserRole = overrideRole ?? session?.role ?? fallbackRole;
  const email = session?.email;
  const name = session?.name;

  return {
    session,
    role,
    email,
    name,
    isLoading,
    refreshSession,
    switchRole,
    logout,
  };
}
