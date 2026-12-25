import { describe, expect, it } from "vitest";

import {
  decodeSocialFeedCursor,
  encodeSocialFeedCursor,
  hasConfiguredSocialFeedSecret,
  hasForbiddenSecretQueryParam,
  inferMimeType,
  isAuthorizedSocialFeedHeader,
  mapMaterialToFeedItem,
  mapNewsToFeedItem,
  normalizeAssetUrl,
  paginateFeedItems,
  parseSocialFeedLimit,
  parseSocialFeedType,
} from "./social-feed.utils";

describe("social-feed utilities", () => {
  it("enforces fail-closed Bearer authorization and blocks secret query params", () => {
    expect(hasConfiguredSocialFeedSecret(undefined)).toBe(false);
    expect(hasConfiguredSocialFeedSecret("   ")).toBe(false);
    expect(hasConfiguredSocialFeedSecret("super-secret")).toBe(true);

    expect(isAuthorizedSocialFeedHeader("Bearer undefined", undefined)).toBe(
      false,
    );
    expect(
      isAuthorizedSocialFeedHeader("Bearer super-secret", "super-secret"),
    ).toBe(true);
    expect(
      isAuthorizedSocialFeedHeader("Bearer wrong-secret", "super-secret"),
    ).toBe(false);
    expect(
      isAuthorizedSocialFeedHeader("super-secret", "super-secret"),
    ).toBe(false);
    expect(isAuthorizedSocialFeedHeader(null, "super-secret")).toBe(false);

    expect(
      hasForbiddenSecretQueryParam(new URLSearchParams("since=2026-12-25")),
    ).toBe(false);
    expect(
      hasForbiddenSecretQueryParam(new URLSearchParams("secret=abc")),
    ).toBe(true);
    expect(
      hasForbiddenSecretQueryParam(new URLSearchParams("token=abc")),
    ).toBe(true);
  });

  it("normalizes R2/public asset URLs and infers MIME types accurately", () => {
    expect(
      normalizeAssetUrl(
        "https://pub-abc123.r2.dev/materials/a-sesi.pdf",
        "https://ogretmenbusra.com",
      ),
    ).toBe("https://r2.ogretmenbusra.com/materials/a-sesi.pdf");

    expect(
      normalizeAssetUrl("/images/cover.webp", "https://ogretmenbusra.com/"),
    ).toBe("https://ogretmenbusra.com/images/cover.webp");

    expect(normalizeAssetUrl("http://insecure.example/a.pdf")).toBeNull();

    expect(inferMimeType("pdf", "https://r2.ogretmenbusra.com/a.pdf")).toBe(
      "application/pdf",
    );
    expect(inferMimeType("docx", null)).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    expect(
      inferMimeType(null, "https://r2.ogretmenbusra.com/news/cover.webp"),
    ).toBe("image/webp");
  });

  it("maps material and news records to the canonical feed contract", () => {
    const materialItem = mapMaterialToFeedItem(
      {
        id: "125",
        slug: "1-sinif-turkce-a-sesi-etkinligi",
        title: "1. Sınıf Türkçe A Sesi Etkinliği",
        description: "A sesi öğretimine yönelik eğlenceli çalışma etkinliği.",
        fileUrl: "https://pub-demo.r2.dev/uploads/raw-file.pdf",
        fileType: "pdf",
        grade: "SINIF_1",
        subject: "TURKCE",
        category: "ETKINLIK",
        createdAt: new Date("2026-12-25T09:00:00.000Z"),
        updatedAt: new Date("2026-12-25T09:15:00.000Z"),
      },
      "https://ogretmenbusra.com",
    );

    expect(materialItem).toEqual({
      id: "material_125",
      type: "material",
      slug: "1-sinif-turkce-a-sesi-etkinligi",
      title: "1. Sınıf Türkçe A Sesi Etkinliği",
      summary: "A sesi öğretimine yönelik eğlenceli çalışma etkinliği.",
      publishedAt: "2026-12-25T09:00:00.000Z",
      updatedAt: "2026-12-25T09:15:00.000Z",
      badges: {
        class: "1. Sınıf",
        lesson: "Türkçe",
        topic: "Etkinlik",
      },
      urls: {
        canonical:
          "https://ogretmenbusra.com/materyal/1-sinif-turkce-a-sesi-etkinligi",
      },
      asset: {
        downloadUrl: "https://r2.ogretmenbusra.com/uploads/raw-file.pdf",
        fileName: "1-sinif-turkce-a-sesi-etkinligi.pdf",
        mimeType: "application/pdf",
      },
    });

    const newsItem = mapNewsToFeedItem(
      {
        id: "42",
        slug: "meb-takvimi-aciklandi",
        title: "MEB 2027 Çalışma Takvimi Açıklandı",
        seoDescription: null,
        summaryText: "Yeni dönem tatil ve sınav tarihleri duyuruldu.",
        label: "MEB Duyurusu",
        imageUrl: "https://r2.ogretmenbusra.com/news/takvim.jpg",
        publishedAt: new Date("2026-12-25T08:00:00.000Z"),
        createdAt: new Date("2026-12-25T07:30:00.000Z"),
        updatedAt: new Date("2026-12-25T08:05:00.000Z"),
      },
      "https://ogretmenbusra.com",
    );

    expect(newsItem.id).toBe("news_42");
    expect(newsItem.type).toBe("news");
    expect(newsItem.badges).toEqual({
      class: null,
      lesson: null,
      topic: "MEB Duyurusu",
    });
    expect(newsItem.urls.canonical).toBe(
      "https://ogretmenbusra.com/haberler/meb-takvimi-aciklandi",
    );
    expect(newsItem.asset).toEqual({
      downloadUrl: "https://r2.ogretmenbusra.com/news/takvim.jpg",
      fileName: "meb-takvimi-aciklandi.jpg",
      mimeType: "image/jpeg",
    });
  });

  it("paginates merged items deterministically using opaque cursors", () => {
    const items = [
      mapMaterialToFeedItem({
        id: "a",
        slug: "item-a",
        title: "Item A",
        description: "Desc A",
        fileUrl: "https://r2.ogretmenbusra.com/a.pdf",
        fileType: "pdf",
        grade: "SINIF_1",
        subject: "TURKCE",
        category: "ETKINLIK",
        createdAt: "2026-12-25T10:00:00.000Z",
        updatedAt: "2026-12-25T10:00:00.000Z",
      }),
      mapNewsToFeedItem({
        id: "b",
        slug: "item-b",
        title: "Item B",
        seoDescription: "Desc B",
        summaryText: "Desc B",
        label: "Haber",
        imageUrl: null,
        publishedAt: "2026-12-25T10:00:00.000Z",
        createdAt: "2026-12-25T10:00:00.000Z",
        updatedAt: "2026-12-25T10:00:00.000Z",
      }),
      mapMaterialToFeedItem({
        id: "c",
        slug: "item-c",
        title: "Item C",
        description: "Desc C",
        fileUrl: "https://r2.ogretmenbusra.com/c.pdf",
        fileType: "pdf",
        grade: "SINIF_2",
        subject: "MATEMATIK",
        category: "ODEV",
        createdAt: "2026-12-24T12:00:00.000Z",
        updatedAt: "2026-12-24T12:00:00.000Z",
      }),
    ];

    const page1 = paginateFeedItems({ items, limit: 2, cursor: null });
    expect(page1.items.map((i) => i.id)).toEqual(["news_b", "material_a"]);
    expect(page1.hasMore).toBe(true);
    expect(page1.nextCursor).toBeTruthy();

    const decoded = decodeSocialFeedCursor(page1.nextCursor as string);
    expect(decoded?.id).toBe("material_a");

    const page2 = paginateFeedItems({ items, limit: 2, cursor: decoded });
    expect(page2.items.map((i) => i.id)).toEqual(["material_c"]);
    expect(page2.hasMore).toBe(false);
    expect(page2.nextCursor).toBeNull();

    expect(
      encodeSocialFeedCursor({
        publishedAt: "2026-12-25T10:00:00.000Z",
        id: "material_a",
      }),
    ).toBe(page1.nextCursor);
    expect(decodeSocialFeedCursor("not-valid-base64-json")).toBeNull();
  });

  it("validates limit and type query parameters safely", () => {
    expect(parseSocialFeedLimit(null)).toBe(20);
    expect(parseSocialFeedLimit("15")).toBe(15);
    expect(parseSocialFeedLimit("0")).toBeNull();
    expect(parseSocialFeedLimit("51")).toBeNull();
    expect(parseSocialFeedLimit("abc")).toBeNull();

    expect(parseSocialFeedType(null)).toBe("all");
    expect(parseSocialFeedType("material")).toBe("material");
    expect(parseSocialFeedType("news")).toBe("news");
    expect(parseSocialFeedType("invalid")).toBeNull();
  });
});
