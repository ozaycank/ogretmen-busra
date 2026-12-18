/**
 * Faz 2: Merkezi sponsor reklam alanları.
 *
 * Bu fazda yalnızca doğrudan sponsor bannerları desteklenir.
 * Google AdSense entegrasyonu ve izin kontrolü Faz 3 kapsamındadır.
 *
 * Sponsor eklemek için ilgili alanda enabled değerini true yapın,
 * banner görselini public/ads/ altında tutun ve sponsor bilgilerini girin.
 */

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
}

export const AD_SLOT_CONFIG: Record<AdSlotId, AdSlotDefinition> = {
  "home-after-latest-materials": {
    enabled: false,
    sponsor: null,
  },
  "materials-after-six": {
    enabled: false,
    sponsor: null,
  },
  "news-list-after-first-group": {
    enabled: false,
    sponsor: null,
  },
  "news-detail-before-related": {
    enabled: false,
    sponsor: null,
  },
  "grade-after-six": {
    enabled: false,
    sponsor: null,
  },
  "subject-after-six": {
    enabled: false,
    sponsor: null,
  },
};
