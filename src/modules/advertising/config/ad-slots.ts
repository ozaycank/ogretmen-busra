/**
 * Faz 2, Faz 3 & Faz 4: Merkezi reklam alanları (Doğrudan Sponsor + Google AdSense).
 *
 * Öncelik sırası:
 * 1. Doğrudan sponsor bannerı (enabled === true, sponsor geçerliyse ve yayın tarih aralığındaysa)
 * 2. Google AdSense (NEXT_PUBLIC_ADSENSE_PUBLISHER_ID + ilgili slot ID tanımlıysa ve kullanıcı izni varsa)
 * 3. Hiçbiri etkin değilse reklam alanı gizlenir.
 *
 * Ortam değişkenleri boş bırakıldığında AdSense betiği ve reklam birimleri
 * hiçbir dış istek yapmadan tamamen kapalı kalır.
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

export type AdSlotId =
  | "home-after-latest-materials"
  | "materials-after-six"
  | "news-list-after-first-group"
  | "news-detail-before-related"
  | "grade-after-six"
  | "subject-after-six";

export interface SponsorCreative {
  advertiserName: string;
  href: `https://${string}`;
  imageSrc: `/${string}`;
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

export interface AdSlotCatalogItem {
  id: AdSlotId;
  label: string;
  placement: string;
  recommendedDimensions: string;
}

const ADSENSE_PUBLISHER_ID_PATTERN = /^ca-pub-\d{16}$/;
const ADSENSE_SLOT_ID_PATTERN = /^\d{6,16}$/;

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

export function hasValidSponsor(
  sponsor: SponsorCreative | null,
): sponsor is SponsorCreative {
  if (!sponsor) {
    return false;
  }

  const hasName = sponsor.advertiserName.trim().length > 0;
  const hasAlt = sponsor.imageAlt.trim().length > 0;
  const hasSafeHref = sponsor.href.startsWith("https://");
  const hasSafeImagePath =
    sponsor.imageSrc.startsWith("/") && !sponsor.imageSrc.startsWith("//");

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

export function getActiveSponsor(
  slot: AdSlotId,
  now: Date = new Date(),
): SponsorCreative | null {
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
  return (Object.entries(AD_SLOT_CONFIG) as Array<[AdSlotId, AdSlotDefinition]>).map(
    ([id, definition]) => ({
      id,
      label: definition.label,
      placement: definition.placement,
      recommendedDimensions: definition.recommendedDimensions,
    }),
  );
}
