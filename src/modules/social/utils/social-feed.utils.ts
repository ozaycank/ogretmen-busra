export type SocialFeedContentType = "material" | "news";
export type SocialFeedTypeFilter = "all" | SocialFeedContentType;

export interface SocialFeedBadges {
  class: string | null;
  lesson: string | null;
  topic: string | null;
}

export interface SocialFeedAsset {
  downloadUrl: string;
  fileName: string;
  mimeType: string;
}

export interface SocialFeedItem {
  id: string;
  type: SocialFeedContentType;
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  updatedAt: string;
  badges: SocialFeedBadges;
  urls: {
    canonical: string;
  };
  asset: SocialFeedAsset | null;
}

export interface SocialFeedCursorPayload {
  publishedAt: string;
  id: string;
}

export interface DecodedSocialFeedCursor extends SocialFeedCursorPayload {
  publishedAtMs: number;
}

export interface MaterialFeedSource {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  fileUrl: string;
  fileType: string;
  grade: string;
  subject: string;
  category: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface NewsFeedSource {
  id: string;
  slug: string;
  title: string;
  seoDescription: string | null;
  summaryText: string;
  label: string;
  imageUrl: string | null;
  publishedAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

const DEFAULT_BASE_URL = "https://ogretmenbusra.com";
const R2_PUBLIC_HOST = "https://r2.ogretmenbusra.com";

const FORBIDDEN_SECRET_QUERY_KEYS = [
  "secret",
  "token",
  "key",
  "api_key",
  "apikey",
  "access_token",
  "authorization",
] as const;

const GRADE_LABEL_MAP: Record<string, string> = {
  OKUL_ONCESI: "Okul Öncesi",
  SINIF_1: "1. Sınıf",
  SINIF_2: "2. Sınıf",
  SINIF_3: "3. Sınıf",
  SINIF_4: "4. Sınıf",
  GENEL: "Genel",
};

const CATEGORY_LABEL_MAP: Record<string, string> = {
  ETKINLIK: "Etkinlik",
  ODEV: "Ödev",
  KONU_ANLATIMI: "Konu Anlatımı",
  KODLAMA: "Kodlama",
  BELIRLI_GUN_VE_HAFTALAR: "Belirli Gün ve Haftalar",
  UZMAN_NOTLARI: "Uzman Notları",
  SINIF_MATERYALLERI: "Sınıf Materyalleri",
  PIKTES_TURKCE: "Piktes Türkçe",
  DEGERLER_EGITIMI: "Değerler Eğitimi",
  INTERAKTIF_OYUN: "İnteraktif Oyun",
};

const SUBJECT_LABEL_MAP: Record<string, string> = {
  TUM_DERSLER: "Tüm Dersler",
  TURKCE: "Türkçe",
  MATEMATIK: "Matematik",
  HAYAT_BILGISI: "Hayat Bilgisi",
  FEN_BILIMLERI: "Fen Bilimleri",
  SOSYAL_BILGILER: "Sosyal Bilgiler",
  INGILIZCE: "İngilizce",
  DIN_KULTURU: "Din Kültürü",
  BEDEN_EGITIMI: "Beden Eğitimi",
  BILISIM: "Bilişim",
  GORSEL_SANATLAR: "Görsel Sanatlar",
  MUZIK: "Müzik",
  DIL_VE_KONUSMA: "Dil ve Konuşma",
  MOTOR_GELISIM: "Motor Gelişim",
  SERBEST_ETKINLIK: "Serbest Etkinlik",
  REHBERLIK: "Rehberlik",
};

const EXTENSION_TO_MIME: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  zip: "application/zip",
  rar: "application/vnd.rar",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
};

export function normalizeBaseUrl(raw?: string): string {
  const value = (raw || DEFAULT_BASE_URL).trim();
  if (!value) {
    return DEFAULT_BASE_URL;
  }
  return value.replace(/\/+$/, "");
}

export function hasConfiguredSocialFeedSecret(secret?: string): boolean {
  return Boolean(secret && secret.trim().length > 0);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }

  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return diff === 0;
}

/**
 * Yalnızca `Authorization: Bearer <SOCIAL_FEED_SECRET>` başlığını doğrular (fail-closed).
 */
export function isAuthorizedSocialFeedHeader(
  authHeader: string | null,
  secret?: string,
): boolean {
  const configured = secret?.trim() ?? "";
  if (!configured || !authHeader) {
    return false;
  }

  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) {
    return false;
  }

  const token = authHeader.slice(prefix.length).trim();
  if (!token) {
    return false;
  }

  return timingSafeStringEqual(token, configured);
}

/**
 * Gizli anahtarın URL query parametresine yanlışlıkla yazılmasını tespit eder.
 */
export function hasForbiddenSecretQueryParam(
  searchParams: URLSearchParams,
): boolean {
  for (const key of searchParams.keys()) {
    if (
      FORBIDDEN_SECRET_QUERY_KEYS.includes(
        key.toLowerCase() as (typeof FORBIDDEN_SECRET_QUERY_KEYS)[number],
      )
    ) {
      return true;
    }
  }
  return false;
}

export function formatGradeBadge(grade: string): string {
  return GRADE_LABEL_MAP[grade] ?? grade.replace(/_/g, " ");
}

export function formatCategoryBadge(category: string): string {
  return CATEGORY_LABEL_MAP[category] ?? category.replace(/_/g, " ");
}

export function formatSubjectBadge(subject: string): string {
  return SUBJECT_LABEL_MAP[subject] ?? subject.replace(/_/g, " ");
}

export function truncateSummary(raw: string, maxLength = 220): string {
  const collapsed = raw.replace(/\s+/g, " ").trim();
  if (collapsed.length <= maxLength) {
    return collapsed;
  }
  return `${collapsed.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function toSafeIsoString(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return new Date(0).toISOString();
  }
  return date.toISOString();
}

export function normalizeAssetUrl(
  rawUrl: string,
  baseUrl: string = DEFAULT_BASE_URL,
): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return null;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return `${normalizeBaseUrl(baseUrl)}${trimmed}`;
  }

  const normalizedR2 = trimmed.includes("pub-")
    ? trimmed.replace(/https:\/\/pub-[a-zA-Z0-9-]+\.r2\.dev/g, R2_PUBLIC_HOST)
    : trimmed;

  if (!normalizedR2.startsWith("https://")) {
    return null;
  }

  return normalizedR2;
}

function extractExtension(value: string): string | null {
  const withoutQuery = value.split(/[?#]/)[0] ?? "";
  const trimmed = withoutQuery.trim().toLowerCase();
  if (!trimmed) {
    return null;
  }

  if (!trimmed.includes("/") && !trimmed.includes(".")) {
    return trimmed.replace(/[^a-z0-9]/g, "") || null;
  }

  const lastDot = trimmed.lastIndexOf(".");
  const lastSlash = trimmed.lastIndexOf("/");
  if (lastDot > lastSlash && lastDot < trimmed.length - 1) {
    const ext = trimmed.slice(lastDot + 1).replace(/[^a-z0-9]/g, "");
    return ext || null;
  }

  return null;
}

export function inferMimeType(
  fileType?: string | null,
  url?: string | null,
): string {
  const extFromType = fileType ? extractExtension(fileType) : null;
  if (extFromType && EXTENSION_TO_MIME[extFromType]) {
    return EXTENSION_TO_MIME[extFromType];
  }

  const extFromUrl = url ? extractExtension(url) : null;
  if (extFromUrl && EXTENSION_TO_MIME[extFromUrl]) {
    return EXTENSION_TO_MIME[extFromUrl];
  }

  return "application/octet-stream";
}

export function buildAssetFileName(
  slug: string,
  downloadUrl: string,
  fileType?: string | null,
): string {
  const safeSlug =
    slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "") || "dosya";

  const ext =
    (fileType ? extractExtension(fileType) : null) ||
    extractExtension(downloadUrl);

  return ext ? `${safeSlug}.${ext}` : safeSlug;
}

export function mapMaterialToFeedItem(
  material: MaterialFeedSource,
  baseUrl: string = DEFAULT_BASE_URL,
): SocialFeedItem {
  const origin = normalizeBaseUrl(baseUrl);
  const classLabel = formatGradeBadge(material.grade);
  const lessonLabel = formatSubjectBadge(material.subject);
  const topicLabel = formatCategoryBadge(material.category);

  const fallbackSummary = `${classLabel} ${lessonLabel} dersi için ${material.title} (${topicLabel.toLowerCase()}).`;
  const summary = truncateSummary(
    material.description?.trim() || fallbackSummary,
  );

  const downloadUrl = normalizeAssetUrl(material.fileUrl, origin);
  const asset: SocialFeedAsset | null = downloadUrl
    ? {
        downloadUrl,
        fileName: buildAssetFileName(
          material.slug,
          downloadUrl,
          material.fileType,
        ),
        mimeType: inferMimeType(material.fileType, downloadUrl),
      }
    : null;

  return {
    id: `material_${material.id}`,
    type: "material",
    slug: material.slug,
    title: material.title.trim(),
    summary,
    publishedAt: toSafeIsoString(material.createdAt),
    updatedAt: toSafeIsoString(material.updatedAt),
    badges: {
      class: classLabel,
      lesson: lessonLabel,
      topic: topicLabel,
    },
    urls: {
      canonical: `${origin}/materyal/${material.slug}`,
    },
    asset,
  };
}

export function mapNewsToFeedItem(
  news: NewsFeedSource,
  baseUrl: string = DEFAULT_BASE_URL,
): SocialFeedItem {
  const origin = normalizeBaseUrl(baseUrl);
  const publishedSource = news.publishedAt ?? news.createdAt;
  const summary = truncateSummary(
    news.seoDescription?.trim() || news.summaryText || news.title,
  );

  const downloadUrl = news.imageUrl
    ? normalizeAssetUrl(news.imageUrl, origin)
    : null;
  const asset: SocialFeedAsset | null = downloadUrl
    ? {
        downloadUrl,
        fileName: buildAssetFileName(news.slug, downloadUrl),
        mimeType: inferMimeType(null, downloadUrl),
      }
    : null;

  return {
    id: `news_${news.id}`,
    type: "news",
    slug: news.slug,
    title: news.title.trim(),
    summary,
    publishedAt: toSafeIsoString(publishedSource),
    updatedAt: toSafeIsoString(news.updatedAt),
    badges: {
      class: null,
      lesson: null,
      topic: news.label.trim() || "Eğitim Gündemi",
    },
    urls: {
      canonical: `${origin}/haberler/${news.slug}`,
    },
    asset,
  };
}

export function encodeSocialFeedCursor(
  payload: SocialFeedCursorPayload,
): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeSocialFeedCursor(
  raw: string,
): DecodedSocialFeedCursor | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) {
    return null;
  }

  try {
    const decoded = Buffer.from(trimmed, "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as Partial<SocialFeedCursorPayload>;
    if (
      typeof parsed.publishedAt !== "string" ||
      typeof parsed.id !== "string" ||
      parsed.id.trim().length === 0
    ) {
      return null;
    }

    const publishedAtMs = Date.parse(parsed.publishedAt);
    if (Number.isNaN(publishedAtMs)) {
      return null;
    }

    return {
      publishedAt: new Date(publishedAtMs).toISOString(),
      publishedAtMs,
      id: parsed.id,
    };
  } catch {
    return null;
  }
}

export function parseSocialFeedLimit(raw: string | null): number | null {
  if (raw === null || raw.trim() === "") {
    return 20;
  }

  if (!/^\d+$/.test(raw.trim())) {
    return null;
  }

  const parsed = Number.parseInt(raw.trim(), 10);
  if (parsed < 1 || parsed > 50) {
    return null;
  }

  return parsed;
}

export function parseSocialFeedType(
  raw: string | null,
): SocialFeedTypeFilter | null {
  if (raw === null || raw.trim() === "") {
    return "all";
  }

  const normalized = raw.trim().toLowerCase();
  if (
    normalized === "all" ||
    normalized === "material" ||
    normalized === "news"
  ) {
    return normalized;
  }

  return null;
}

/**
 * Birleştirilmiş materyal ve haber listesini deterministik biçimde
 * (publishedAt DESC, id DESC) sıralar ve cursor tabanlı sayfalar.
 */
export function paginateFeedItems(params: {
  items: SocialFeedItem[];
  limit: number;
  cursor: DecodedSocialFeedCursor | null;
}): {
  items: SocialFeedItem[];
  hasMore: boolean;
  nextCursor: string | null;
} {
  const { items, limit, cursor } = params;

  const sorted = [...items].sort((a, b) => {
    const timeDiff = Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return b.id.localeCompare(a.id);
  });

  const filtered = cursor
    ? sorted.filter((item) => {
        const itemMs = Date.parse(item.publishedAt);
        if (itemMs < cursor.publishedAtMs) {
          return true;
        }
        if (itemMs === cursor.publishedAtMs) {
          return item.id.localeCompare(cursor.id) < 0;
        }
        return false;
      })
    : sorted;

  const hasMore = filtered.length > limit;
  const pageItems = filtered.slice(0, limit);
  const lastItem = pageItems[pageItems.length - 1];

  return {
    items: pageItems,
    hasMore,
    nextCursor:
      hasMore && lastItem
        ? encodeSocialFeedCursor({
            publishedAt: lastItem.publishedAt,
            id: lastItem.id,
          })
        : null,
  };
}
