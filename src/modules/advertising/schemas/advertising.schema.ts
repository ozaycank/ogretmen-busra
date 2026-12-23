import { z } from "zod";

import {
  AD_DELIVERY_MODES,
  AD_SLOT_IDS,
  DEFAULT_ADVERTISING_CONFIG,
  isSafeBannerImageSrc,
  type AdSlotId,
  type AdvertisingSettingsConfig,
  type RuntimeAdSlotConfig,
} from "../config/ad-slots";

const optionalIsoDateSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined))
  .refine(
    (value) => value === undefined || !Number.isNaN(Date.parse(value)),
    "Geçerli bir tarih/saat değeri girin.",
  );

export const SponsorCreativeSchema = z
  .object({
    advertiserName: z
      .string()
      .trim()
      .min(2, "Sponsor / marka adı en az 2 karakter olmalıdır.")
      .max(100, "Sponsor / marka adı en fazla 100 karakter olabilir."),
    href: z
      .string()
      .trim()
      .url("Geçerli bir hedef URL girin.")
      .refine(
        (value): value is `https://${string}` => value.startsWith("https://"),
        "Hedef URL yalnızca https:// ile başlamalıdır.",
      ),
    imageSrc: z
      .string()
      .trim()
      .min(2, "Banner görsel adresi zorunludur.")
      .max(500, "Banner görsel adresi çok uzun.")
      .refine(
        isSafeBannerImageSrc,
        "Görsel yolu /ads/... veya https://r2.ogretmenbusra.com/... olmalıdır.",
      ),
    imageAlt: z
      .string()
      .trim()
      .min(3, "Görsel alt metni en az 3 karakter olmalıdır.")
      .max(160, "Görsel alt metni en fazla 160 karakter olabilir."),
    startsAt: optionalIsoDateSchema,
    endsAt: optionalIsoDateSchema,
  })
  .superRefine((value, ctx) => {
    if (value.startsAt && value.endsAt) {
      const startMs = Date.parse(value.startsAt);
      const endMs = Date.parse(value.endsAt);
      if (endMs < startMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["endsAt"],
          message: "Yayın bitiş tarihi başlangıç tarihinden önce olamaz.",
        });
      }
    }
  });

export const RuntimeAdSlotConfigSchema = z
  .object({
    enabled: z.boolean(),
    mode: z.enum(AD_DELIVERY_MODES),
    sponsor: SponsorCreativeSchema.nullable(),
  })
  .superRefine((value, ctx) => {
    if (
      value.enabled &&
      (value.mode === "SPONSOR_FIRST" || value.mode === "SPONSOR_ONLY") &&
      !value.sponsor
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sponsor"],
        message:
          "Sponsor modunda alanı aktif etmek için sponsor bilgilerini doldurmalısınız.",
      });
    }
  });

export const AdvertisingSettingsSchema = z.object({
  slots: z.object({
    "home-after-latest-materials": RuntimeAdSlotConfigSchema,
    "materials-after-six": RuntimeAdSlotConfigSchema,
    "grade-after-six": RuntimeAdSlotConfigSchema,
    "subject-after-six": RuntimeAdSlotConfigSchema,
    "news-list-after-first-group": RuntimeAdSlotConfigSchema,
    "news-detail-before-related": RuntimeAdSlotConfigSchema,
  }),
});

export const SaveAdvertisingSettingsSchema = z.object({
  config: AdvertisingSettingsSchema,
  reason: z
    .string()
    .trim()
    .max(255, "Değişiklik sebebi en fazla 255 karakter olabilir.")
    .optional()
    .transform((value) =>
      value && value.length > 0 ? value : "Reklam ayarları güncellendi",
    ),
});

/**
 * Veritabanından okunan JSON değerini güvenli biçimde varsayılan yapılandırmayla birleştirir.
 * Bozuk veya eksik alanlar varsa siteyi kırmadan ilgili slot için güvenli varsayılanı korur.
 */
export function mergeAdvertisingSettings(
  raw: unknown,
): AdvertisingSettingsConfig {
  const mergedSlots: Record<AdSlotId, RuntimeAdSlotConfig> = {
    "home-after-latest-materials": {
      ...DEFAULT_ADVERTISING_CONFIG.slots["home-after-latest-materials"],
    },
    "materials-after-six": {
      ...DEFAULT_ADVERTISING_CONFIG.slots["materials-after-six"],
    },
    "grade-after-six": {
      ...DEFAULT_ADVERTISING_CONFIG.slots["grade-after-six"],
    },
    "subject-after-six": {
      ...DEFAULT_ADVERTISING_CONFIG.slots["subject-after-six"],
    },
    "news-list-after-first-group": {
      ...DEFAULT_ADVERTISING_CONFIG.slots["news-list-after-first-group"],
    },
    "news-detail-before-related": {
      ...DEFAULT_ADVERTISING_CONFIG.slots["news-detail-before-related"],
    },
  };

  if (!raw || typeof raw !== "object") {
    return { slots: mergedSlots };
  }

  const record = raw as { slots?: Record<string, unknown> };
  if (!record.slots || typeof record.slots !== "object") {
    return { slots: mergedSlots };
  }

  for (const slotId of AD_SLOT_IDS) {
    const candidate = record.slots[slotId];
    const parsed = RuntimeAdSlotConfigSchema.safeParse(candidate);
    if (parsed.success) {
      mergedSlots[slotId] = parsed.data;
    }
  }

  return { slots: mergedSlots };
}

export function countEnabledSlots(config: AdvertisingSettingsConfig): number {
  return AD_SLOT_IDS.filter(
    (slotId) =>
      config.slots[slotId].enabled && config.slots[slotId].mode !== "DISABLED",
  ).length;
}
