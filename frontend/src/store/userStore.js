import { create } from "zustand";
import { DEMO_USER, DEMO_EXAMINER } from "@/lib/demo-data";

export const useUserStore = create((set) => ({
  user: null,
  role: null,
  isAuthenticated: false,
  setUser: (user) =>
    set({
      user,
      role: user?.role || null,
      isAuthenticated: Boolean(user),
    }),
  updateProfileState: (partial) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...partial } : partial,
    })),
  logout: () => set({ user: null, role: null, isAuthenticated: false }),
  setDemoUser: (role = "candidate") => {
    const demo = role === "recruiter" ? DEMO_EXAMINER : DEMO_USER;
    set({
      user: demo,
      role: demo.role,
      isAuthenticated: true,
    });
  },
}));
