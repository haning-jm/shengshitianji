import { create } from 'zustand';

interface AuthState {
  authReady: boolean;
  setAuthReady: (ready: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  authReady: false,
  setAuthReady: (ready: boolean) => set({ authReady: ready }),
}));
