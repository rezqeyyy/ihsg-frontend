"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError, getToken, setToken, type Account, type Entitlement } from "@/lib/api";

interface AuthState {
  ready: boolean;                 // first /api/auth/me finished (or no token)
  account: Account | null;
  ent: Entitlement;               // plan in force ("free" when logged out)
  paid: boolean;
  version: number;                // changes on login / logout / payment -> pages refetch
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
  setAccount: (a: Account) => void;
}

const FREE: Entitlement = { plan: "free", paid: false, source: null };
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAcc] = useState<Account | null>(null);
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(async () => {
    if (!getToken()) { setAcc(null); setReady(true); return; }
    try {
      setAcc(await api.me());
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { setToken(null); setAcc(null); }
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const after = async (token: string) => {
    setToken(token);
    await refresh();
    setVersion((v) => v + 1);
  };

  const value: AuthState = {
    ready, account, version,
    ent: account?.entitlement ?? FREE,
    paid: !!account?.entitlement.paid,
    login: async (email, password) => after((await api.login({ email, password })).token),
    register: async (name, email, password) => after((await api.register({ name, email, password })).token),
    logout: () => { setToken(null); setAcc(null); setVersion((v) => v + 1); },
    refresh: async () => { await refresh(); setVersion((v) => v + 1); },
    setAccount: (a) => { setAcc(a); setVersion((v) => v + 1); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
