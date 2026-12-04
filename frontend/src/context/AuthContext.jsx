"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ENDPOINTS } from "@/constants/routes";
import {
  clearAccessToken,
  clearSessionCookies,
  getAccessToken,
  getCachedUser,
  saveCachedUser,
  setAccessToken,
  syncSessionCookies,
} from "@/lib/auth";
import { useUserStore } from "@/store/userStore";
import { isDemoMode } from "@/lib/demo-data";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { user, role, setUser, setDemoUser, logout: clearStore } = useUserStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const hydrate = () => {
      if (isDemoMode()) {
        const demoRole = document.cookie
          .split("; ")
          .find((c) => c.startsWith("testit_role="))
          ?.split("=")[1];
        setDemoUser(demoRole === "recruiter" ? "recruiter" : "candidate");
        if (active) setLoading(false);
        return;
      }

      const token = getAccessToken();
      const cached = getCachedUser();
      const hasSessionCookie =
        typeof document !== "undefined" &&
        document.cookie.split("; ").some((c) => c.startsWith("testit_session="));

      if (cached && token) {
        setUser(cached);
        syncSessionCookies(cached.role);
      }

      if (!hasSessionCookie && !token) {
        if (active) setLoading(false);
        return;
      }

      api
        .get(ENDPOINTS.AUTH.ME)
        .then((data) => {
          if (!active) return;
          if (data?.user) {
            setUser(data.user);
            saveCachedUser(data.user);
            syncSessionCookies(data.user.role);
          }
        })
        .catch((err) => {
          // Clear stale auth only on verified 401 when refresh also failed
          if (active && err?.status === 401 && !getAccessToken()) {
            clearStore();
            clearSessionCookies();
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    hydrate();

    // Re-sync auth state when returning via browser Back/Forward cache (bfcache)
    const onPageShow = () => hydrate();
    window.addEventListener("pageshow", onPageShow);

    return () => {
      active = false;
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [setUser, setDemoUser, clearStore]);

  const persistAuthResult = (data) => {
    if (data?.accessToken) setAccessToken(data.accessToken);
    if (data?.user) {
      setUser(data.user);
      saveCachedUser(data.user);
      syncSessionCookies(data.user.role);
    }
  };

  const login = async (payload) => {
    const data = await api.post(ENDPOINTS.AUTH.LOGIN, payload);
    persistAuthResult(data);
    return data;
  };

  const register = async (payload) => {
    const data = await api.post(ENDPOINTS.AUTH.REGISTER, payload);
    persistAuthResult(data);
    return data;
  };

  const logout = async () => {
    try {
      if (!isDemoMode() && getAccessToken()) {
        await api.post(ENDPOINTS.AUTH.LOGOUT);
      }
    } catch {
      // ignore if backend unreachable
    } finally {
      clearAccessToken();
      clearStore();
      clearSessionCookies();
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuthContext = () => useContext(AuthContext);
