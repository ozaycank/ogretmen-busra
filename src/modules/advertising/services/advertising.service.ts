import { unstable_cache } from "next/cache";

import { prisma } from "@/infrastructure/database/prisma";
import {
  DEFAULT_ADVERTISING_CONFIG,
  type AdvertisingSettingsConfig,
} from "@/modules/advertising/config/ad-slots";
import {
  countEnabledSlots,
  mergeAdvertisingSettings,
} from "@/modules/advertising/schemas/advertising.schema";

export const ADVERTISING_SETTING_KEY = "ADVERTISING_CONFIG";
export const ADVERTISING_CACHE_TAG = "advertising-config";

export interface AdvertisingHistoryEntry {
  id: string;
  changedByName: string;
  changedByRole: string;
  reason: string;
  createdAt: string;
  previousActiveCount: number;
  nextActiveCount: number;
}

async function fetchAdvertisingConfigFromDb(): Promise<AdvertisingSettingsConfig> {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: ADVERTISING_SETTING_KEY },
      select: { value: true },
    });

    if (!setting) {
      return DEFAULT_ADVERTISING_CONFIG;
    }

    return mergeAdvertisingSettings(setting.value);
  } catch {
    return DEFAULT_ADVERTISING_CONFIG;
  }
}

const getCachedAdvertisingConfig = unstable_cache(
  fetchAdvertisingConfigFromDb,
  ["advertising-config-v1"],
  {
    tags: [ADVERTISING_CACHE_TAG],
    revalidate: 300,
  },
);

/**
 * Public sayfalar için önbellekli reklam yapılandırmasını döner.
 * Admin kaydı yapıldığında `revalidateTag(ADVERTISING_CACHE_TAG, { expire: 0 })`
 * ile anında yenilenir; DB erişilemezse güvenli varsayılana düşer.
 */
export async function getAdvertisingConfig(): Promise<AdvertisingSettingsConfig> {
  return getCachedAdvertisingConfig();
}

/**
 * Admin yönetim ekranı için önbelleksiz güncel reklam yapılandırmasını okur.
 */
export async function getAdvertisingConfigFresh(): Promise<AdvertisingSettingsConfig> {
  return fetchAdvertisingConfigFromDb();
}

/**
 * Reklam yapılandırmasına ait SettingHistory kayıtlarını kullanıcı adlarıyla döner.
 */
export async function getAdvertisingHistory(
  limit = 25,
): Promise<AdvertisingHistoryEntry[]> {
  try {
    const rows = await prisma.settingHistory.findMany({
      where: { settingKey: ADVERTISING_SETTING_KEY },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    if (rows.length === 0) {
      return [];
    }

    const userIds = Array.from(new Set(rows.map((row) => row.changedBy)));
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, role: true },
    });

    const userMap = new Map(users.map((user) => [user.id, user]));

    return rows.map((row) => {
      const actor = userMap.get(row.changedBy);
      const oldConfig = mergeAdvertisingSettings(row.oldValue);
      const newConfig = mergeAdvertisingSettings(row.newValue);

      return {
        id: row.id,
        changedByName: actor?.name ?? "Yetkili Kullanıcı",
        changedByRole: actor?.role ?? "ADMIN",
        reason: row.reason || "Reklam ayarları güncellendi",
        createdAt: row.createdAt.toISOString(),
        previousActiveCount: countEnabledSlots(oldConfig),
        nextActiveCount: countEnabledSlots(newConfig),
      };
    });
  } catch {
    return [];
  }
}
