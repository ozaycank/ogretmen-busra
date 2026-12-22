import { describe, expect, it } from "vitest";

import {
  AD_SLOT_CONFIG,
  getActiveSponsor,
  getAdSenseAdsTxtLine,
  getAdSlotCatalog,
  hasValidSponsor,
  isSponsorWithinSchedule,
  type SponsorCreative,
} from "./ad-slots";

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

  it("validates sponsor creative URLs, image paths, and metadata safely", () => {
    expect(hasValidSponsor(baseSponsor)).toBe(true);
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
        imageSrc: "//cdn.example.com/banner.png" as `/${string}`,
      }),
    ).toBe(false);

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
});
