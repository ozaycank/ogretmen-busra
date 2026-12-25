import { NextRequest, NextResponse } from "next/server";
import { FileStatus, PostStatus, type Prisma } from "@prisma/client";

import { prisma } from "@/infrastructure/database/prisma";
import { logger } from "@/infrastructure/logger";
import { createNewsExcerpt } from "@/modules/news/utils/news-content";
import {
  decodeSocialFeedCursor,
  hasConfiguredSocialFeedSecret,
  hasForbiddenSecretQueryParam,
  isAuthorizedSocialFeedHeader,
  mapMaterialToFeedItem,
  mapNewsToFeedItem,
  normalizeBaseUrl,
  paginateFeedItems,
  parseSocialFeedLimit,
  parseSocialFeedType,
  type SocialFeedItem,
} from "@/modules/social/utils/social-feed.utils";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  Vary: "Authorization",
} as const;

function jsonResponse(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: NO_STORE_HEADERS,
  });
}

export async function GET(req: NextRequest) {
  const secret = process.env.SOCIAL_FEED_SECRET;

  if (!hasConfiguredSocialFeedSecret(secret)) {
    logger.warn("SOCIAL_FEED_SECRET environment variable is not configured.");
    return jsonResponse(
      { error: "Social feed service is not configured." },
      503,
    );
  }

  const { searchParams } = req.nextUrl;

  if (hasForbiddenSecretQueryParam(searchParams)) {
    return jsonResponse(
      {
        error:
          "Gizli anahtar URL parametresine yazılamaz. Authorization: Bearer başlığını kullanın.",
      },
      400,
    );
  }

  const authHeader = req.headers.get("authorization");
  if (!isAuthorizedSocialFeedHeader(authHeader, secret)) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const typeFilter = parseSocialFeedType(searchParams.get("type"));
  if (!typeFilter) {
    return jsonResponse(
      { error: "Geçersiz type parametresi. Değer: all | material | news" },
      400,
    );
  }

  const limit = parseSocialFeedLimit(searchParams.get("limit"));
  if (limit === null) {
    return jsonResponse(
      { error: "Geçersiz limit parametresi. 1 ile 50 arasında tam sayı girin." },
      400,
    );
  }

  const rawSince = searchParams.get("since")?.trim() ?? "";
  let sinceDate: Date | null = null;
  if (rawSince.length > 0) {
    const parsedMs = Date.parse(rawSince);
    if (Number.isNaN(parsedMs)) {
      return jsonResponse(
        { error: "Geçersiz since parametresi. ISO-8601 tarih biçimi kullanın." },
        400,
      );
    }
    sinceDate = new Date(parsedMs);
  }

  const rawCursor = searchParams.get("cursor")?.trim() ?? "";
  const cursor = rawCursor.length > 0 ? decodeSocialFeedCursor(rawCursor) : null;
  if (rawCursor.length > 0 && !cursor) {
    return jsonResponse({ error: "Geçersiz cursor parametresi." }, 400);
  }

  const baseUrl = normalizeBaseUrl(process.env.NEXT_PUBLIC_APP_URL);
  const fetchTake = limit + 15;
  const cursorDate = cursor ? new Date(cursor.publishedAtMs) : null;

  try {
    const includeMaterials = typeFilter === "all" || typeFilter === "material";
    const includeNews = typeFilter === "all" || typeFilter === "news";

    const materialAndFilters: Prisma.MaterialWhereInput[] = [
      { status: FileStatus.APPROVED },
    ];
    if (sinceDate) {
      materialAndFilters.push({
        OR: [
          { createdAt: { gte: sinceDate } },
          { updatedAt: { gte: sinceDate } },
        ],
      });
    }
    if (cursorDate) {
      materialAndFilters.push({ createdAt: { lte: cursorDate } });
    }

    const newsAndFilters: Prisma.NewsWhereInput[] = [
      { status: PostStatus.PUBLISHED },
    ];
    if (sinceDate) {
      newsAndFilters.push({
        OR: [
          { publishedAt: { gte: sinceDate } },
          { createdAt: { gte: sinceDate } },
          { updatedAt: { gte: sinceDate } },
        ],
      });
    }
    if (cursorDate) {
      newsAndFilters.push({
        OR: [
          { publishedAt: { lte: cursorDate } },
          {
            AND: [{ publishedAt: null }, { createdAt: { lte: cursorDate } }],
          },
        ],
      });
    }

    const [materials, newsList] = await Promise.all([
      includeMaterials
        ? prisma.material.findMany({
            where: { AND: materialAndFilters },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: fetchTake,
            select: {
              id: true,
              slug: true,
              title: true,
              description: true,
              fileUrl: true,
              fileType: true,
              grade: true,
              subject: true,
              category: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        : Promise.resolve([]),
      includeNews
        ? prisma.news.findMany({
            where: { AND: newsAndFilters },
            orderBy: [
              { publishedAt: "desc" },
              { createdAt: "desc" },
              { id: "desc" },
            ],
            take: fetchTake,
            select: {
              id: true,
              slug: true,
              title: true,
              seoDescription: true,
              content: true,
              label: true,
              imageUrl: true,
              publishedAt: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        : Promise.resolve([]),
    ]);

    const combined: SocialFeedItem[] = [
      ...materials.map((material) => mapMaterialToFeedItem(material, baseUrl)),
      ...newsList.map((news) =>
        mapNewsToFeedItem(
          {
            id: news.id,
            slug: news.slug,
            title: news.title,
            seoDescription: news.seoDescription,
            summaryText: createNewsExcerpt(news.content, 200),
            label: news.label,
            imageUrl: news.imageUrl,
            publishedAt: news.publishedAt,
            createdAt: news.createdAt,
            updatedAt: news.updatedAt,
          },
          baseUrl,
        ),
      ),
    ];

    const page = paginateFeedItems({
      items: combined,
      limit,
      cursor,
    });

    return jsonResponse({
      items: page.items,
      pagination: {
        limit,
        hasMore: page.hasMore,
        nextCursor: page.nextCursor,
      },
      meta: {
        type: typeFilter,
        since: sinceDate ? sinceDate.toISOString() : null,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error: unknown) {
    logger.error({ err: error }, "Social feed endpoint query failed.");
    return jsonResponse({ error: "Feed verisi alınamadı." }, 500);
  }
}
