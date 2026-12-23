import { describe, expect, it } from "vitest";

import {
  AD_SLOT_CONFIG,
  DEFAULT_ADVERTISING_CONFIG,
  getActiveSponsor,
  getAdSenseAdsTxtLine,
  getAdSlotCatalog,
  hasValidSponsor,
  isSafeBannerImageSrc,
  isSponsorWithinSchedule,
  resolveSlotRuntime,
  type AdvertisingSettingsConfig,
  type SponsorCreative,
} from "./ad-slots";
import {
  mergeAdvertisingSettings,
  SaveAdvertisingSettingsSchema,
} from "../schemas/advertising.schema";

const baseSponsor: SponsorCreative = {
  advertiserName: "Örnek Eğitim Yayınevi",
  href: "https://ornek-yayinevi.example",
  imageSrc: "/ads/ornek-banner.webp",
  imageAlt: "Örnek Eğitim Yayınevi kampanya görseli",
};

describe("ad-slots configuration and helpers", () => {
  it("keeps all configured slots disabled by default without active sponsors", () => {
    const catalog = getAdSlotCatalog();
    expect(catalog).toHaveLength(6);

    for (const item of catalog) {
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.placement.length).toBeGreaterThan(0);
      expect(item.recommendedDimensions.length).toBeGreaterThan(0);
      expect(AD_SLOT_CONFIG[item.id].enabled).toBe(false);
      expect(getActiveSponsor(item.id)).toBeNull();
    }
  });

  it("validates sponsor creative URLs, R2/local image paths, and metadata safely", () => {
    expect(hasValidSponsor(baseSponsor)).toBe(true);
    expect(
      hasValidSponsor({
        ...baseSponsor,
        imageSrc: "https://r2.ogretmenbusra.com/ads/banner-1.webp",
      }),
    ).toBe(true);
    expect(hasValidSponsor(null)).toBe(false);

    expect(
      hasValidSponsor({
        ...baseSponsor,
        advertiserName: "   ",
      }),
    ).toBe(false);

    expect(
      hasValidSponsor({
        ...baseSponsor,
        imageSrc: "//cdn.example.com/banner.png",
      }),
    ).toBe(false);

    expect(isSafeBannerImageSrc("https://evil.example/banner.png")).toBe(false);

    expect(
      hasValidSponsor({
        ...baseSponsor,
        href: "http://insecure.example" as `https://${string}`,
      }),
    ).toBe(false);
  });

  it("enforces sponsor campaign start and end dates with fail-closed parsing", () => {
    const now = new Date("2026-12-22T12:00:00Z");

    expect(isSponsorWithinSchedule(baseSponsor, now)).toBe(true);

    expect(
      isSponsorWithinSchedule(
        {
          ...baseSponsor,
          startsAt: "2026-12-20T00:00:00Z",
          endsAt: "2026-12-30T23:59:59Z",
        },
        now,
      ),
    ).toBe(true);

    expect(
      isSponsorWithinSchedule(
        {
          ...baseSponsor,
          startsAt: "2026-12-25T00:00:00Z",
        },
        now,
      ),
    ).toBe(false);

    expect(
      isSponsorWithinSchedule(
        {
          ...baseSponsor,
          endsAt: "2026-12-21T23:59:59Z",
        },
        now,
      ),
    ).toBe(false);

    expect(
      isSponsorWithinSchedule(
        {
          ...baseSponsor,
          startsAt: "not-a-valid-date",
        },
        now,
      ),
    ).toBe(false);

    expect(
      isSponsorWithinSchedule(
        {
          ...baseSponsor,
          startsAt: "2026-12-25T00:00:00Z",
          endsAt: "2026-12-20T00:00:00Z",
        },
        now,
      ),
    ).toBe(false);
  });

  it("builds valid ads.txt line only for valid AdSense publisher IDs", () => {
    expect(getAdSenseAdsTxtLine("ca-pub-1234567890123456")).toBe(
      "google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0",
    );
    expect(getAdSenseAdsTxtLine("pub-1234567890123456")).toBeNull();
    expect(getAdSenseAdsTxtLine("ca-pub-short")).toBeNull();
    expect(getAdSenseAdsTxtLine(null)).toBeNull();
  });

  it("resolves runtime slot priority, scheduling, and AdSense fallback correctly", () => {
    const now = new Date("2026-12-23T10:00:00Z");

    const liveConfig: AdvertisingSettingsConfig = {
      slots: {
        ...DEFAULT_ADVERTISING_CONFIG.slots,
        "home-after-latest-materials": {
          enabled: true,
          mode: "SPONSOR_FIRST",
          sponsor: {
            ...baseSponsor,
            startsAt: "2026-12-20T00:00:00Z",
            endsAt: "2026-12-30T23:59:59Z",
          },
        },
        "materials-after-six": {
          enabled: true,
          mode: "SPONSOR_FIRST",
          sponsor: {
            ...baseSponsor,
            startsAt: "2026-12-28T00:00:00Z",
          },
        },
        "grade-after-six": {
          enabled: true,
          mode: "SPONSOR_ONLY",
          sponsor: {
            ...baseSponsor,
            endsAt: "2026-12-20T00:00:00Z",
          },
        },
        "subject-after-six": {
          enabled: true,
          mode: "ADSENSE_ONLY",
          sponsor: baseSponsor,
        },
        "news-list-after-first-group": {
          enabled: true,
          mode: "DISABLED",
          sponsor: baseSponsor,
        },
      },
    };

    const home = resolveSlotRuntime("home-after-latest-materials", liveConfig, now);
    expect(home.scheduleState).toBe("SPONSOR_LIVE");
    expect(home.activeSponsor?.advertiserName).toBe(baseSponsor.advertiserName);
    expect(home.allowAdSense).toBe(false);

    const materials = resolveSlotRuntime("materials-after-six", liveConfig, now);
    expect(materials.scheduleState).toBe("SPONSOR_SCHEDULED");
    expect(materials.activeSponsor).toBeNull();
    expect(materials.allowAdSense).toBe(true);

    const grade = resolveSlotRuntime("grade-after-six", liveConfig, now);
    expect(grade.scheduleState).toBe("SPONSOR_EXPIRED");
    expect(grade.activeSponsor).toBeNull();
    expect(grade.allowAdSense).toBe(false);

    const subject = resolveSlotRuntime("subject-after-six", liveConfig, now);
    expect(subject.scheduleState).toBe("ADSENSE_ONLY");
    expect(subject.activeSponsor).toBeNull();
    expect(subject.allowAdSense).toBe(true);

    const newsList = resolveSlotRuntime(
      "news-list-after-first-group",
      liveConfig,
      now,
    );
    expect(newsList.scheduleState).toBe("DISABLED");
    expect(newsList.activeSponsor).toBeNull();
    expect(newsList.allowAdSense).toBe(false);
  });

  it("merges partial or corrupt stored settings safely and validates saves with Zod", () => {
    const merged = mergeAdvertisingSettings({
      slots: {
        "home-after-latest-materials": {
          enabled: true,
          mode: "ADSENSE_ONLY",
          sponsor: null,
        },
        "materials-after-six": {
          enabled: "invalid",
        },
      },
    });

    expect(merged.slots["home-after-latest-materials"].mode).toBe("ADSENSE_ONLY");
    expect(merged.slots["materials-after-six"]).toEqual(
      DEFAULT_ADVERTISING_CONFIG.slots["materials-after-six"],
    );

    const validSave = SaveAdvertisingSettingsSchema.safeParse({
      config: DEFAULT_ADVERTISING_CONFIG,
      reason: "Test güncellemesi",
    });
    expect(validSave.success).toBe(true);

    const invalidSave = SaveAdvertisingSettingsSchema.safeParse({
      config: {
        slots: {
          ...DEFAULT_ADVERTISING_CONFIG.slots,
          "home-after-latest-materials": {
            enabled: true,
            mode: "SPONSOR_ONLY",
            sponsor: null,
          },
        },
      },
    });
    expect(invalidSave.success).toBe(false);
  });
});
