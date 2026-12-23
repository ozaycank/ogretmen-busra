"use client";

import { createContext, useContext } from "react";

import {
  DEFAULT_ADVERTISING_CONFIG,
  type AdvertisingSettingsConfig,
} from "@/modules/advertising/config/ad-slots";

const AdvertisingConfigContext = createContext<AdvertisingSettingsConfig>(
  DEFAULT_ADVERTISING_CONFIG,
);

export function AdvertisingConfigProvider({
  config,
  children,
}: {
  config: AdvertisingSettingsConfig;
  children: React.ReactNode;
}) {
  return (
    <AdvertisingConfigContext.Provider value={config}>
      {children}
    </AdvertisingConfigContext.Provider>
  );
}

export function useAdvertisingConfig(): AdvertisingSettingsConfig {
  return useContext(AdvertisingConfigContext);
}
