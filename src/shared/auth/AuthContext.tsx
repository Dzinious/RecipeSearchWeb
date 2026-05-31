import { createContext, useContext, useEffect, useMemo, useState } from "react";

type AuthSession = {
  token: string;
  userId: number | null;
  role: string | null;
};

type AuthContextValue = {
  session: AuthSession | null;
  signIn: (token: string) => void;
  signOut: () => void;
};

const STORAGE_KEY = "recipesearch.web.auth";
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function decodeJwt(token: string): AuthSession {
  const payload = token.split(".")[1];
  const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
  const decoded = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")));
  const userId = Number(
    decoded.nameid ??
      decoded["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ??
      decoded.sub ??
      null,
  );
  const role =
    decoded.role ?? decoded["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ?? null;

  return {
    token,
    userId: Number.isFinite(userId) ? userId : null,
    role,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);

  useEffect(() => {
    const token = localStorage.getItem(STORAGE_KEY);
    if (!token) return;
    try {
      setSession(decodeJwt(token));
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      signIn: (token) => {
        localStorage.setItem(STORAGE_KEY, token);
        setSession(decodeJwt(token));
      },
      signOut: () => {
        localStorage.removeItem(STORAGE_KEY);
        setSession(null);
      },
    }),
    [session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
