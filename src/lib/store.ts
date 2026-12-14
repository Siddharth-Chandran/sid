'use client';

import { create } from 'zustand';
import type {
  QualityTierSetting,
  ResolvedQualityTier,
} from '@/lib/quality/adaptiveQualityManager';
import { getAchievementsContent } from '@/lib/content';

export type AppMode = 'experience' | 'recruiter';
export type ThemeMode = 'dark' | 'light';
export type MotionMode = 'normal' | 'reduced' | 'calm';
export type InputDevice = 'keyboard' | 'mouse' | 'touch' | 'gamepad';
export type PauseTabId =
  | 'graphics'
  | 'sound'
  | 'motion'
  | 'controls'
  | 'access'
  | 'fast-travel'
  | 'resume';

export interface SoundSettings {
  enabled: boolean;
  muted: boolean;
  master: number;
  music: number;
  ui: number;
  haptics: boolean;
}

export interface SessionTelemetry {
  startedAt: number;
  visitedRoutes: string[];
  paintedWorlds: string[];
  toysInteracted: string[];
  interactionsCount: number;
  fastTravelCount: number;
  xrayToggles: number;
}

export interface AchievementToast {
  id: string;
  title: string;
  description: string;
  hidden: boolean;
  unlockedAt: number;
}

export interface WorldCoords {
  x: number;
  y: number;
  z: number;
}

interface PersistedData {
  theme?: ThemeMode;
  qualityTier?: QualityTierSetting;
  motionMode?: MotionMode;
  readableFont?: boolean;
  highContrast?: boolean;
  screenShake?: boolean;
  sound?: Partial<SoundSettings>;
  unlockedAchievements?: string[];
}

const STORAGE_KEY = 'playtest.karthic.v1';

function readPersisted(): PersistedData {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedData;
  } catch {
    return {};
  }
}

function writePersisted(data: PersistedData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota or private browsing — fail quietly
  }
}

export interface PlaytestState {
  // Mode & Theme
  mode: AppMode;
  theme: ThemeMode;
  bootPhase: 'boot' | 'title' | 'overworld';

  // Quality
  qualityTier: QualityTierSetting;
  resolvedTier: ResolvedQualityTier;
  fps: number;
  resolutionScale: number;
  dprCap: number;
  userOverride: boolean;

  // Motion & Accessibility
  motionMode: MotionMode;
  readableFont: boolean;
  highContrast: boolean;
  screenShake: boolean;

  // Sound (opt-in, muted until first gesture)
  sound: SoundSettings;

  // Input & HUD
  inputDevice: InputDevice;
  worldCoords: WorldCoords;
  pauseOpen: boolean;
  pauseTab: PauseTabId;
  fastTravelOpen: boolean;
  modalTrigger: 'pointer' | 'keyboard';

  // Local Telemetry & Achievements
  telemetry: SessionTelemetry;
  unlockedAchievements: string[];
  toastQueue: AchievementToast[];

  // Actions
  hydrateFromStorage: () => void;
  setMode: (mode: AppMode) => void;
  setTheme: (theme: ThemeMode) => void;
  setBootPhase: (phase: 'boot' | 'title' | 'overworld') => void;
  setQualityTier: (tier: QualityTierSetting) => void;
  syncQualitySnapshot: (snap: {
    resolvedTier: ResolvedQualityTier;
    fps: number;
    resolutionScale: number;
    dprCap: number;
    userOverride: boolean;
  }) => void;
  setMotionMode: (mode: MotionMode) => void;
  setReadableFont: (enabled: boolean) => void;
  setHighContrast: (enabled: boolean) => void;
  setScreenShake: (enabled: boolean) => void;
  updateSound: (patch: Partial<SoundSettings>) => void;
  setInputDevice: (device: InputDevice) => void;
  setWorldCoords: (coords: WorldCoords) => void;
  setPauseOpen: (open: boolean, tab?: PauseTabId, trigger?: 'pointer' | 'keyboard') => void;
  setPauseTab: (tab: PauseTabId) => void;
  setFastTravelOpen: (open: boolean, trigger?: 'pointer' | 'keyboard') => void;
  recordRouteVisit: (route: string) => void;
  recordPaintedWorld: (slug: string) => void;
  recordToyInteraction: (toyId: string) => void;
  recordInteraction: () => void;
  recordXrayToggle: () => void;
  unlockAchievement: (achievementId: string) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_SOUND: SoundSettings = {
  enabled: false,
  muted: true,
  master: 0.7,
  music: 0.45,
  ui: 0.75,
  haptics: true,
};

function persistCurrent(state: PlaytestState): void {
  writePersisted({
    theme: state.theme,
    qualityTier: state.qualityTier,
    motionMode: state.motionMode,
    readableFont: state.readableFont,
    highContrast: state.highContrast,
    screenShake: state.screenShake,
    sound: state.sound,
    unlockedAchievements: state.unlockedAchievements,
  });
}

export const usePlaytestStore = create<PlaytestState>((set, get) => ({
  mode: 'experience',
  theme: 'dark',
  bootPhase: 'boot',

  qualityTier: 'auto',
  resolvedTier: 'high',
  fps: 60,
  resolutionScale: 1.0,
  dprCap: 2.0,
  userOverride: false,

  motionMode: 'normal',
  readableFont: false,
  highContrast: false,
  screenShake: true,

  sound: DEFAULT_SOUND,

  inputDevice: 'mouse',
  worldCoords: { x: 0, y: 0, z: 0 },
  pauseOpen: false,
  pauseTab: 'graphics',
  fastTravelOpen: false,
  modalTrigger: 'pointer',

  telemetry: {
    startedAt: Date.now(),
    visitedRoutes: ['/'],
    paintedWorlds: [],
    toysInteracted: [],
    interactionsCount: 0,
    fastTravelCount: 0,
    xrayToggles: 0,
  },
  unlockedAchievements: [],
  toastQueue: [],

  hydrateFromStorage: () => {
    const saved = readPersisted();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    set((state) => ({
      theme: saved.theme ?? state.theme,
      qualityTier: saved.qualityTier ?? state.qualityTier,
      userOverride: Boolean(saved.qualityTier && saved.qualityTier !== 'auto'),
      motionMode: saved.motionMode ?? (prefersReduced ? 'reduced' : state.motionMode),
      readableFont: saved.readableFont ?? state.readableFont,
      highContrast: saved.highContrast ?? state.highContrast,
      screenShake:
        saved.motionMode === 'calm' || saved.motionMode === 'reduced'
          ? false
          : (saved.screenShake ?? state.screenShake),
      sound: {
        ...state.sound,
        ...saved.sound,
        // Always start muted until explicit user gesture per §7
        muted: true,
      },
      unlockedAchievements: Array.isArray(saved.unlockedAchievements)
        ? saved.unlockedAchievements
        : state.unlockedAchievements,
    }));
  },

  setMode: (mode) => {
    const prefersLight =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: light)').matches;
    set((state) => {
      const nextTheme: ThemeMode =
        mode === 'recruiter' ? (prefersLight ? 'light' : 'light') : 'dark';
      const next: PlaytestState = {
        ...state,
        mode,
        theme: nextTheme,
        resolvedTier: mode === 'recruiter' ? 'off' : state.resolvedTier === 'off' ? 'high' : state.resolvedTier,
      };
      persistCurrent(next);
      return next;
    });
  },

  setTheme: (theme) => {
    set((state) => {
      const next = { ...state, theme };
      persistCurrent(next);
      return next;
    });
  },

  setBootPhase: (bootPhase) => set({ bootPhase }),

  setQualityTier: (qualityTier) => {
    set((state) => {
      const userOverride = qualityTier !== 'auto';
      const resolvedTier: ResolvedQualityTier =
        qualityTier === 'auto' ? state.resolvedTier : qualityTier;
      const next = { ...state, qualityTier, resolvedTier, userOverride };
      persistCurrent(next);
      return next;
    });
  },

  syncQualitySnapshot: (snap) => {
    set({
      resolvedTier: snap.resolvedTier,
      fps: snap.fps,
      resolutionScale: snap.resolutionScale,
      dprCap: snap.dprCap,
      userOverride: snap.userOverride,
    });
  },

  setMotionMode: (motionMode) => {
    set((state) => {
      const next: PlaytestState = {
        ...state,
        motionMode,
        screenShake: motionMode === 'normal' ? state.screenShake : false,
        sound:
          motionMode === 'calm'
            ? { ...state.sound, haptics: false }
            : state.sound,
      };
      persistCurrent(next);
      return next;
    });
    if (motionMode === 'calm') {
      get().unlockAchievement('no-hud-no-problem');
    }
  },

  setReadableFont: (readableFont) => {
    set((state) => {
      const next = { ...state, readableFont };
      persistCurrent(next);
      return next;
    });
  },

  setHighContrast: (highContrast) => {
    set((state) => {
      const next = { ...state, highContrast };
      persistCurrent(next);
      return next;
    });
  },

  setScreenShake: (screenShake) => {
    set((state) => {
      const next = { ...state, screenShake };
      persistCurrent(next);
      return next;
    });
  },

  updateSound: (patch) => {
    set((state) => {
      const next: PlaytestState = {
        ...state,
        sound: { ...state.sound, ...patch },
      };
      persistCurrent(next);
      return next;
    });
  },

  setInputDevice: (inputDevice) => {
    if (get().inputDevice !== inputDevice) {
      set({ inputDevice });
    }
  },

  setWorldCoords: (worldCoords) => set({ worldCoords }),

  setPauseOpen: (pauseOpen, tab, trigger = 'pointer') => {
    set((state) => ({
      pauseOpen,
      pauseTab: tab ?? state.pauseTab,
      fastTravelOpen: pauseOpen ? false : state.fastTravelOpen,
      modalTrigger: trigger,
    }));
    if (pauseOpen && get().telemetry.toysInteracted.length === 0) {
      get().unlockAchievement('pause-menu-inspector');
    }
  },

  setPauseTab: (pauseTab) => set({ pauseTab }),

  setFastTravelOpen: (fastTravelOpen, trigger = 'pointer') => {
    set((state) => ({
      fastTravelOpen,
      pauseOpen: fastTravelOpen ? false : state.pauseOpen,
      modalTrigger: trigger,
      telemetry: fastTravelOpen
        ? { ...state.telemetry, fastTravelCount: state.telemetry.fastTravelCount + 1 }
        : state.telemetry,
    }));
  },

  recordRouteVisit: (route) => {
    set((state) => {
      const visited = state.telemetry.visitedRoutes.includes(route)
        ? state.telemetry.visitedRoutes
        : [...state.telemetry.visitedRoutes, route];
      return {
        telemetry: {
          ...state.telemetry,
          visitedRoutes: visited,
        },
      };
    });

    const elapsedMs = Date.now() - get().telemetry.startedAt;
    if ((route === '/about' || route === '/contact') && elapsedMs < 20_000) {
      get().unlockAchievement('speedrun-pb');
    }
    if (route === '/about') {
      get().unlockAchievement('save-file-loaded');
    }
  },

  recordPaintedWorld: (slug) => {
    set((state) => {
      if (state.telemetry.paintedWorlds.includes(slug)) {
        return state;
      }
      return {
        telemetry: {
          ...state.telemetry,
          paintedWorlds: [...state.telemetry.paintedWorlds, slug],
          interactionsCount: state.telemetry.interactionsCount + 1,
        },
      };
    });
    if (get().telemetry.paintedWorlds.length >= 8) {
      get().unlockAchievement('texture-pass-complete');
    }
  },

  recordToyInteraction: (toyId) => {
    set((state) => {
      const toys = state.telemetry.toysInteracted.includes(toyId)
        ? state.telemetry.toysInteracted
        : [...state.telemetry.toysInteracted, toyId];
      return {
        telemetry: {
          ...state.telemetry,
          toysInteracted: toys,
          interactionsCount: state.telemetry.interactionsCount + 1,
        },
      };
    });
  },

  recordInteraction: () => {
    set((state) => ({
      telemetry: {
        ...state.telemetry,
        interactionsCount: state.telemetry.interactionsCount + 1,
      },
    }));
  },

  recordXrayToggle: () => {
    set((state) => ({
      telemetry: {
        ...state.telemetry,
        xrayToggles: state.telemetry.xrayToggles + 1,
        interactionsCount: state.telemetry.interactionsCount + 1,
      },
    }));
  },

  unlockAchievement: (achievementId) => {
    const state = get();
    if (state.unlockedAchievements.includes(achievementId)) return;

    const catalog = getAchievementsContent();
    const item = catalog.items.find((entry) => entry.id === achievementId);
    if (!item) return;

    const toast: AchievementToast = {
      id: item.id,
      title: item.title,
      description: item.description,
      hidden: item.hidden,
      unlockedAt: Date.now(),
    };

    set((prev) => {
      const next: PlaytestState = {
        ...prev,
        unlockedAchievements: [...prev.unlockedAchievements, achievementId],
        toastQueue: [...prev.toastQueue.slice(-2), toast],
      };
      persistCurrent(next);
      return next;
    });
  },

  dismissToast: (id) => {
    set((state) => ({
      toastQueue: state.toastQueue.filter((t) => t.id !== id),
    }));
  },
}));

export function computePlaytestArchetype(
  telemetry: SessionTelemetry,
  unlockedCount: number,
  mode: AppMode
): 'mapper' | 'tinkerer' | 'speedrunner' | 'completionist' | 'reader' {
  if (unlockedCount >= 6) return 'completionist';
  if (telemetry.toysInteracted.length >= 2 || telemetry.xrayToggles >= 3) {
    return 'tinkerer';
  }
  if (telemetry.paintedWorlds.length >= 4) return 'mapper';
  if (
    mode === 'recruiter' ||
    telemetry.fastTravelCount >= 2 ||
    Date.now() - telemetry.startedAt < 45_000
  ) {
    return 'speedrunner';
  }
  return 'reader';
}
