"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";

// Gelecekte eklenebilecek kategoriler için genişletilebilir tip
export type CookiePreferences = {
  necessary: boolean; // Her zaman true olmak zorundadır
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
};

type CookieContextType = {
  preferences: CookiePreferences;
  isLoaded: boolean;
  hasDecided: boolean;
  updatePreferences: (newPrefs: Partial<CookiePreferences>) => void;
  acceptAll: () => void;
  rejectAllOptional: () => void;
};

type ConsentSnapshot = {
  preferences: CookiePreferences;
  isLoaded: boolean;
  hasDecided: boolean;
};

const defaultPreferences: CookiePreferences = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
};

const SERVER_SNAPSHOT: ConsentSnapshot = {
  preferences: defaultPreferences,
  isLoaded: false,
  hasDecided: false,
};

const CLIENT_UNDECIDED_SNAPSHOT: ConsentSnapshot = {
  preferences: defaultPreferences,
  isLoaded: true,
  hasDecided: false,
};

const CookieContext = createContext<CookieContextType | undefined>(undefined);

const COOKIE_STORAGE_KEY = "busra_ogretmen_cookie_consent";

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined = undefined;
let cachedSnapshot: ConsentSnapshot = CLIENT_UNDECIDED_SNAPSHOT;
let inMemoryOverride: ConsentSnapshot | null = null;

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === COOKIE_STORAGE_KEY) {
      cachedRaw = undefined;
      inMemoryOverride = null;
      listener();
    }
  };

  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function parseStoredPreferences(raw: string): CookiePreferences | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const record = parsed as Partial<Record<keyof CookiePreferences, unknown>>;

    return {
      necessary: true,
      functional: Boolean(record.functional),
      analytics: Boolean(record.analytics),
      marketing: Boolean(record.marketing),
    };
  } catch {
    return null;
  }
}

function getClientSnapshot(): ConsentSnapshot {
  if (typeof window === "undefined") {
    return SERVER_SNAPSHOT;
  }

  try {
    const raw = window.localStorage.getItem(COOKIE_STORAGE_KEY);

    if (raw === null) {
      return inMemoryOverride ?? CLIENT_UNDECIDED_SNAPSHOT;
    }

    if (raw === cachedRaw) {
      return cachedSnapshot;
    }

    const parsed = parseStoredPreferences(raw);
    cachedRaw = raw;

    if (!parsed) {
      cachedSnapshot = inMemoryOverride ?? CLIENT_UNDECIDED_SNAPSHOT;
      return cachedSnapshot;
    }

    cachedSnapshot = {
      preferences: parsed,
      isLoaded: true,
      hasDecided: true,
    };
    inMemoryOverride = null;
    return cachedSnapshot;
  } catch {
    return inMemoryOverride ?? CLIENT_UNDECIDED_SNAPSHOT;
  }
}

function getServerSnapshot(): ConsentSnapshot {
  return SERVER_SNAPSHOT;
}

function persistPreferences(prefs: CookiePreferences) {
  const normalized: CookiePreferences = {
    necessary: true,
    functional: Boolean(prefs.functional),
    analytics: Boolean(prefs.analytics),
    marketing: Boolean(prefs.marketing),
  };

  const nextSnapshot: ConsentSnapshot = {
    preferences: normalized,
    isLoaded: true,
    hasDecided: true,
  };

  inMemoryOverride = nextSnapshot;

  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify(normalized);
      window.localStorage.setItem(COOKIE_STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedSnapshot = nextSnapshot;
      inMemoryOverride = null;
    } catch {
      // Tarayıcı depolama erişimi kısıtlıysa mevcut oturumda bellek içi tercih korunur.
    }
  }

  emitChange();
}

export function CookieProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const updatePreferences = (newPrefs: Partial<CookiePreferences>) => {
    const current = getClientSnapshot().preferences;
    persistPreferences({ ...current, ...newPrefs, necessary: true });
  };

  const acceptAll = () => {
    persistPreferences({
      necessary: true,
      functional: true,
      analytics: true,
      marketing: true,
    });
  };

  const rejectAllOptional = () => {
    persistPreferences(defaultPreferences);
  };

  return (
    <CookieContext.Provider
      value={{
        preferences: snapshot.preferences,
        isLoaded: snapshot.isLoaded,
        hasDecided: snapshot.hasDecided,
        updatePreferences,
        acceptAll,
        rejectAllOptional,
      }}
    >
      {children}
    </CookieContext.Provider>
  );
}

export function useCookieConsent() {
  const context = useContext(CookieContext);
  if (context === undefined) {
    throw new Error("useCookieConsent must be used within a CookieProvider");
  }
  return context;
}
