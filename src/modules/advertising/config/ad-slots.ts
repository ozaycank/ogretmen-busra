/**
 * Faz 2 & Faz 3: Merkezi reklam alanları (Doğrudan Sponsor + Google AdSense).
 *
 * Öncelik sırası:
 * 1. Doğrudan sponsor bannerı (enabled === true ve sponsor geçerliyse)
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
}

export interface AdSlotDefinition {
  enabled: boolean;
  sponsor: SponsorCreative | null;
  allowAdSense: boolean;
  adsenseSlotId: string | null;
}

const ADSENSE_PUBLISHER_ID_PATTERN = /^ca-pub-\d{16}$/;
const ADSENSE_SLOT_ID_PATTERN = /^\d{6,16}$/;

function sanitizePublisherId(raw?: string): string | null {
  const value = raw?.trim() ?? "";
  return ADSENSE_PUBLISHER_ID_PATTERN.test(value) ? value : null;
}

function sanitizeSlotId(raw?: string): string | null {
  const value = raw?.trim() ?? "";
  return ADSENSE_SLOT_ID_PATTERN.test(value) ? value : null;
}

export const ADSENSE_PUBLISHER_ID: string | null = sanitizePublisherId(
  process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID,
);

export function isAdSenseEnabled(): boolean {
  return ADSENSE_PUBLISHER_ID !== null;
}

export function getAdSenseAdsTxtLine(): string | null {
  if (!ADSENSE_PUBLISHER_ID) {
    return null;
  }

  const pubId = ADSENSE_PUBLISHER_ID.replace(/^ca-/, "");
  return `google.com, ${pubId}, DIRECT, f08c47fec0942fa0`;
}

export function hasValidSponsor(
  sponsor: SponsorCreative | null,
): sponsor is SponsorCreative {
  if (!sponsor) {
    return false;
  }

  const hasSafeHref = sponsor.href.startsWith("https://");
  const hasSafeImagePath =
    sponsor.imageSrc.startsWith("/") && !sponsor.imageSrc.startsWith("//");

  return hasSafeHref && hasSafeImagePath;
}

export const AD_SLOT_CONFIG: Record<AdSlotId, AdSlotDefinition> = {
  "home-after-latest-materials": {
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME),
  },
  "materials-after-six": {
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_MATERIALS,
    ),
  },
  "news-list-after-first-group": {
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_NEWS_LIST,
    ),
  },
  "news-detail-before-related": {
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(
      process.env.NEXT_PUBLIC_ADSENSE_SLOT_NEWS_DETAIL,
    ),
  },
  "grade-after-six": {
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(process.env.NEXT_PUBLIC_ADSENSE_SLOT_GRADE),
  },
  "subject-after-six": {
    enabled: false,
    sponsor: null,
    allowAdSense: true,
    adsenseSlotId: sanitizeSlotId(process.env.NEXT_PUBLIC_ADSENSE_SLOT_SUBJECT),
  },
};
