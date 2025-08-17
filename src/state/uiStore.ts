import { create } from 'zustand';

export type AppScreen = 'Home' | 'Markets' | 'Portfolio' | 'Messages' | 'Property' | 'Shop' | 'Settings';

interface UIState {
  activeScreen: AppScreen;
  setActiveScreen: (screen: AppScreen) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeScreen: 'Markets',
  setActiveScreen: (screen) => set({ activeScreen: screen }),
}));
