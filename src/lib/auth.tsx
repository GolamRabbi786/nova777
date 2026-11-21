import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;
type AuthMode = "login" | "register";

type AuthState = {
  session: Session | null;
  user: User | null;
  ready: boolean;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  authOpen: boolean;
  authMode: AuthMode;
  openAuth: (mode?: AuthMode) => void;
  closeAuth: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export const profileKey = (uid: string | undefined) => ["profile", uid] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const qc = useQueryClient();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    // Remember an invite code from a shared link (?r=CODE)
    const r = new URLSearchParams(window.location.search).get("r");
    if (r && /^[a-z0-9]{4,16}$/i.test(r)) window.localStorage.setItem("invite_code", r);
    return () => sub.subscription.unsubscribe();
  }, []);

  const uid = session?.user.id;
  const profileQuery = useQuery({
    queryKey: profileKey(uid),
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", uid!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Blocked players are signed out right away.
  const blocked = profileQuery.data?.is_blocked;
  useEffect(() => {
    if (!blocked) return;
    toast.error("Your account has been blocked. Please contact support.");
    void supabase.auth.signOut().then(() => qc.clear());
  }, [blocked, qc]);

  const refreshProfile = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: profileKey(uid) });
  }, [qc, uid]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    qc.clear();
  }, [qc]);

  const value = useMemo<AuthState>(
    () => ({
      session,
      user: session?.user ?? null,
      ready,
      profile: profileQuery.data ?? null,
      refreshProfile,
      authOpen,
      authMode,
      openAuth: (mode = "login") => {
        setAuthMode(mode);
        setAuthOpen(true);
      },
      closeAuth: () => setAuthOpen(false),
      signOut,
    }),
    [session, ready, profileQuery.data, refreshProfile, authOpen, authMode, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
