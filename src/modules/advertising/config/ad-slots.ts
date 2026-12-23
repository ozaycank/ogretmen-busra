/**
 * Faz 2, Faz 3, Faz 4 & Faz 5C: Merkezi reklam alanları (Doğrudan Sponsor + Google AdSense + Admin Yönetimi).
 *
 * Öncelik sırası (varsayılan SPONSOR_FIRST modunda):
 * 1. Doğrudan sponsor bannerı (slot aktif, sponsor geçerliyse ve yayın tarih aralığındaysa)
 * 2. Google AdSense (NEXT_PUBLIC_ADSENSE_PUBLISHER_ID + ilgili slot ID tanımlıysa ve kullanıcı izni varsa)
 * 3. Hiçbiri etkin değilse reklam alanı gizlenir.
 *
 * Veritabanında (SystemSetting) özel bir yapılandırma yoksa bu dosyadaki güvenli
 * varsayılan değerler (tüm sponsorlar kapalı) devreye girer.
 */

export type AdsByGoogleQueue = Array<Record<string, unknown>> & {
  requestNonPersonalizedAds?: 0 | 1;
  pauseAdRequests?: 0 | 1;
};

declare global {
  interface Window {
    adsbygoogle?: AdsByGoogleQueue;
  }
}

export const AD_SLOT_IDS = [
  "home-after-latest-materials",
  "materials-after-six",
  "grade-after-six",
  "subject-after-six",
  "news-list-after-first-group",
  "news-detail-before-related",
] as const;

export type AdSlotId = (typeof AD_SLOT_IDS)[number];

export const AD_DELIVERY_MODES = [
  "SPONSOR_FIRST",
  "SPONSOR_ONLY",
  "ADSENSE_ONLY",
  "DISABLED",
] as const;

export type AdDeliveryMode = (typeof AD_DELIVERY_MODES)[number];

export const AD_DELIVERY_MODE_LABELS: Record<AdDeliveryMode, string> = {
  SPONSOR_FIRST: "Sponsor Öncelikli (Yedek: AdSense)",
  SPONSOR_ONLY: "Yalnızca Doğrudan Sponsor",
  ADSENSE_ONLY: "Yalnızca Google AdSense",
  DISABLED: "Alanı Gizle (Kapalı)",
};

export interface SponsorCreative {
  advertiserName: string;
  href: `https://${string}`;
  imageSrc: string;
  imageAlt: string;
  /** Opsiyonel yayın başlangıç tarihi (ISO-8601, örn. "2026-12-25T00:00:00+03:00") */
  startsAt?: string;
  /** Opsiyonel yayın bitiş tarihi (ISO-8601, örn. "2027-01-25T23:59:59+03:00") */
  endsAt?: string;
}

export interface AdSlotDefinition {
  label: string;
  placement: string;
  recommendedDimensions: string;
  enabled: boolean;
  sponsor: SponsorCreative | null;
  allowAdSense: boolean;
  adsenseSlotId: string | null;
}

export interface RuntimeAdSlotConfig {
  enabled: boolean;
  mode: AdDeliveryMode;
  sponsor: SponsorCreative | null;
}

export interface AdvertisingSettingsConfig {
  slots: Record<AdSlotId, RuntimeAdSlotConfig>;
}

export interface AdSlotCatalogItem {
  id: AdSlotId;
  label: string;
  placement: string;
  recommendedDimensions: string;
}

export type SlotScheduleState =
  | "DISABLED"
  | "SPONSOR_LIVE"
  | "SPONSOR_SCHEDULED"
  | "SPONSOR_EXPIRED"
  | "ADSENSE_ONLY"
  | "NO_CREATIVE";

export interface ResolvedSlotRuntime {
  activeSponsor: SponsorCreative | null;
  allowAdSense: boolean;
  scheduleState: SlotScheduleState;
}

const ADSENSE_PUBLISHER_ID_PATTERN = /^ca-pub-\d{16}$/;
const ADSENSE_SLOT_ID_PATTERN = /^\d{6,16}$/;
const ALLOWED_R2_ORIGIN = "https://r2.ogretmenbusra.com/";

function sanitizePublisherId(raw?: string | null): string | null {
  const value = raw?.trim() ?? "";
  return ADSENSE_PUBLISHER_ID_PATTERN.test(value) ? value : null;
}

function sanitizeSlotId(raw?: string | null): string | null {
  const value = raw?.trim() ?? "";
  return ADSENSE_SLOT_ID_PATTERN.test(value) ? value : null;
}

export const ADSENSE_PUBLISHER_ID: string | null = sanitizePublisherId(
  process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID,
);

export function isAdSenseEnabled(): boolean {
  return ADSENSE_PUBLISHER_ID !== null;
}

export function getAdSenseAdsTxtLine(
  publisherId: string | null = ADSENSE_PUBLISHER_ID,
): string | null {
  const validId = sanitizePublisherId(publisherId);
  if (!validId) {
    return null;
  }

  const pubId = validId.replace(/^ca-/, "");
  return `google.com, ${pubId}, DIRECT, f08c47fec0942fa0`;
}

export function isSafeBannerImageSrc(raw: string): boolean {
  const value = raw.trim();
  if (!value || /\s/.test(value)) {
    return false;
  }

  if (value.startsWith("/") && !value.startsWith("//")) {
    return value.length > 1;
  }

  if (value.startsWith(ALLOWED_R2_ORIGIN)) {
    return value.length > ALLOWED_R2_ORIGIN.length;
  }

  return false;
}

export function hasValidSponsor(
  sponsor: SponsorCreative | null,
): sponsor is SponsorCreative {
  if (!sponsor) {
    return false;
  }

  const hasName = sponsor.advertiserName.trim().length > 0;
  const hasAlt = sponsor.imageAlt.trim().length > 0;
  const hasSafeHref =
    sponsor.href.startsWith("https://") && sponsor.href.trim().length > 10;
  const hasSafeImagePath = isSafeBannerImageSrc(sponsor.imageSrc);

  return hasName && hasAlt && hasSafeHref && hasSafeImagePath;
}

export function isSponsorWithinSchedule(
  sponsor: SponsorCreative,
  now: Date = new Date(),
): boolean {
  const nowMs = now.getTime();
  if (Number.isNaN(nowMs)) {
    return false;
  }

  let startMs: number | null = null;
  let endMs: number | null = null;

  if (sponsor.startsAt !== undefined) {
    startMs = Date.parse(sponsor.startsAt);
    if (Number.isNaN(startMs)) {
      return false;
    }
  }

  if (sponsor.endsAt !== undefined) {
    endMs = Date.parse(sponsor.endsAt);
    if (Number.isNaN(endMs)) {
      return false;
    }
  }

  if (startMs !== null && endMs !== null && endMs < startMs) {
    return false;
  }

  if (startMs !== null && nowMs < startMs) {
    return false;
  }

  if (endMs !== null && nowMs > endMs) {
    return false;
  }

  return true;
}

export const AD_SLOT_CONFIG: Record<AdSlotId, AdSlotDefinition> = {
  "home-after-latest-materials": {
    label: "Ana Sayfa Yatay Alan",
    placement: "Ana sayfada son eklenen 6 materyalden sonra",
    recommendedDimensions: "1200 x 300 px (4:1 yatay banner)",
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME),
  },
  "materials-after-six": {
    label: "Materyal Listesi Alanı",
    placement: "Tüm materyaller listesinde ilk 6 karttan sonra",
    recommendedDimensions: "1200 x 300 px (4:1 yatay banner)",
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_MATERIALS,
    ),
  },
  "grade-after-six": {
    label: "Sınıf Sayfası Alanı",
    placement: "Sınıf bazlı materyal listesinde ilk gruptan sonra",
    recommendedDimensions: "1200 x 300 px (4:1 yatay banner)",
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(process.env.NEXT_PUBLIC_ADSENSE_SLOT_GRADE),
  },
  "subject-after-six": {
    label: "Ders Sayfası Alanı",
    placement: "Ders bazlı materyal listesinde ilk gruptan sonra",
    recommendedDimensions: "1200 x 300 px (4:1 yatay banner)",
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(process.env.NEXT_PUBLIC_ADSENSE_SLOT_SUBJECT),
  },
  "news-list-after-first-group": {
    label: "Eğitim Haberleri Listesi",
    placement: "Eğitim haberleri sayfasında ilk haber grubundan sonra",
    recommendedDimensions: "1200 x 300 px (4:1 yatay banner)",
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_NEWS_LIST,
    ),
  },
  "news-detail-before-related": {
    label: "Haber Detay Sonu",
    placement: "Uzun eğitim haberlerinin sonunda, ilgili haberler öncesinde",
    recommendedDimensions: "1200 x 300 px (4:1 yatay banner)",
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_NEWS_DETAIL,
    ),
  },
};

export const DEFAULT_ADVERTISING_CONFIG: AdvertisingSettingsConfig = {
  slots: {
    "home-after-latest-materials": {
      enabled: false,
      mode: "SPONSOR_FIRST",
      sponsor: null,
    },
    "materials-after-six": {
      enabled: false,
      mode: "SPONSOR_FIRST",
      sponsor: null,
    },
    "grade-after-six": {
      enabled: false,
      mode: "SPONSOR_FIRST",
      sponsor: null,
    },
    "subject-after-six": {
      enabled: false,
      mode: "SPONSOR_FIRST",
      sponsor: null,
    },
    "news-list-after-first-group": {
      enabled: false,
      mode: "SPONSOR_FIRST",
      sponsor: null,
    },
    "news-detail-before-related": {
      enabled: false,
      mode: "SPONSOR_FIRST",
      sponsor: null,
    },
  },
};

export function resolveSlotRuntime(
  slot: AdSlotId,
  config: AdvertisingSettingsConfig = DEFAULT_ADVERTISING_CONFIG,
  now: Date = new Date(),
): ResolvedSlotRuntime {
  const staticDef = AD_SLOT_CONFIG[slot];
  const runtimeSlot = config.slots[slot] ?? DEFAULT_ADVERTISING_CONFIG.slots[slot];

  if (runtimeSlot.mode === "DISABLED") {
    return {
      activeSponsor: null,
      allowAdSense: false,
      scheduleState: "DISABLED",
    };
  }

  if (runtimeSlot.mode === "ADSENSE_ONLY") {
    return {
      activeSponsor: null,
      allowAdSense: runtimeSlot.enabled && staticDef.allowAdSense,
      scheduleState: runtimeSlot.enabled ? "ADSENSE_ONLY" : "DISABLED",
    };
  }

  const candidateSponsor = runtimeSlot.sponsor ?? staticDef.sponsor;
  const allowAdSenseFallback =
    runtimeSlot.mode === "SPONSOR_FIRST" && staticDef.allowAdSense;

  if (!runtimeSlot.enabled) {
    return {
      activeSponsor: null,
      allowAdSense: allowAdSenseFallback,
      scheduleState: "DISABLED",
    };
  }

  if (!hasValidSponsor(candidateSponsor)) {
    return {
      activeSponsor: null,
      allowAdSense: allowAdSenseFallback,
      scheduleState: "NO_CREATIVE",
    };
  }

  const nowMs = now.getTime();
  const startMs = candidateSponsor.startsAt
    ? Date.parse(candidateSponsor.startsAt)
    : null;
  const endMs = candidateSponsor.endsAt
    ? Date.parse(candidateSponsor.endsAt)
    : null;

  if (
    (startMs !== null && Number.isNaN(startMs)) ||
    (endMs !== null && Number.isNaN(endMs)) ||
    (startMs !== null && endMs !== null && endMs < startMs)
  ) {
    return {
      activeSponsor: null,
      allowAdSense: allowAdSenseFallback,
      scheduleState: "NO_CREATIVE",
    };
  }

  if (startMs !== null && nowMs < startMs) {
    return {
      activeSponsor: null,
      allowAdSense: allowAdSenseFallback,
      scheduleState: "SPONSOR_SCHEDULED",
    };
  }

  if (endMs !== null && nowMs > endMs) {
    return {
      activeSponsor: null,
      allowAdSense: allowAdSenseFallback,
      scheduleState: "SPONSOR_EXPIRED",
    };
  }

  return {
    activeSponsor: candidateSponsor,
    allowAdSense: false,
    scheduleState: "SPONSOR_LIVE",
  };
}

export function getActiveSponsor(
  slot: AdSlotId,
  now: Date = new Date(),
  config?: AdvertisingSettingsConfig,
): SponsorCreative | null {
  if (config) {
    return resolveSlotRuntime(slot, config, now).activeSponsor;
  }

  const configuration = AD_SLOT_CONFIG[slot];
  if (!configuration.enabled || !hasValidSponsor(configuration.sponsor)) {
    return null;
  }

  if (!isSponsorWithinSchedule(configuration.sponsor, now)) {
    return null;
  }

  return configuration.sponsor;
}

export function getAdSlotCatalog(): AdSlotCatalogItem[] {
  return AD_SLOT_IDS.map((id) => {
    const definition = AD_SLOT_CONFIG[id];
    return {
      id,
      label: definition.label,
      placement: definition.placement,
      recommendedDimensions: definition.recommendedDimensions,
    };
  });
}
