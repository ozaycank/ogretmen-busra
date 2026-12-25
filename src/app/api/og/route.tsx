import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { FileStatus, PostStatus } from "@prisma/client";

import { prisma } from "@/infrastructure/database/prisma";
import { createNewsExcerpt } from "@/modules/news/utils/news-content";
import {
  formatCategoryBadge,
  formatGradeBadge,
  formatSubjectBadge,
  truncateSummary,
} from "@/modules/social/utils/social-feed.utils";

export const runtime = "nodejs";

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

interface OgCardData {
  eyebrow: string;
  title: string;
  summary: string;
  badges: string[];
  footerNote: string;
  accentColor: string;
}

const DEFAULT_CARD: OgCardData = {
  eyebrow: "ogretmenbusra.com",
  title: "Büşra Öğretmen | Ücretsiz Eğitim Materyalleri",
  summary:
    "Okul öncesi ve 1–4. sınıf Maarif Modeli uyumlu yazdırılabilir PDF etkinlikler, çalışma kağıtları ve eğitim haberleri.",
  badges: ["Okul Öncesi & İlkokul", "Ücretsiz PDF", "Maarif Modeli"],
  footerNote: "Öğretmenler, öğrenciler ve veliler için ücretsiz paylaşım arşivi",
  accentColor: "#0284c7",
};

async function resolveOgCardData(
  type: string | null,
  slug: string | null,
): Promise<OgCardData> {
  if (!slug || !type) {
    return DEFAULT_CARD;
  }

  try {
    if (type === "material") {
      const material = await prisma.material.findFirst({
        where: { slug, status: FileStatus.APPROVED },
        select: {
          title: true,
          description: true,
          grade: true,
          subject: true,
          category: true,
          fileType: true,
        },
      });

      if (!material) {
        return DEFAULT_CARD;
      }

      const gradeLabel = formatGradeBadge(material.grade);
      const subjectLabel = formatSubjectBadge(material.subject);
      const categoryLabel = formatCategoryBadge(material.category);
      const fileTag = material.fileType.trim().toUpperCase() || "PDF";

      return {
        eyebrow: "Ücretsiz Eğitim Materyali",
        title: truncateSummary(material.title, 92),
        summary: truncateSummary(
          material.description?.trim() ||
            `${gradeLabel} ${subjectLabel} dersi için ücretsiz ${categoryLabel.toLowerCase()} materyali.`,
          155,
        ),
        badges: [gradeLabel, subjectLabel, categoryLabel],
        footerNote: `${fileTag} • Hemen ücretsiz incele ve indir`,
        accentColor: "#0284c7",
      };
    }

    if (type === "news") {
      const news = await prisma.news.findFirst({
        where: { slug, status: PostStatus.PUBLISHED },
        select: {
          title: true,
          seoDescription: true,
          content: true,
          label: true,
        },
      });

      if (!news) {
        return DEFAULT_CARD;
      }

      return {
        eyebrow: "Eğitim Gündemi",
        title: truncateSummary(news.title, 92),
        summary: truncateSummary(
          news.seoDescription?.trim() || createNewsExcerpt(news.content, 155),
          155,
        ),
        badges: [news.label.trim() || "Eğitim Haberi", "ogretmenbusra.com"],
        footerNote: "Güncel MEB duyuruları ve eğitim gelişmeleri",
        accentColor: "#e11d48",
      };
    }
  } catch {
    return DEFAULT_CARD;
  }

  return DEFAULT_CARD;
}

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");
  const slug = req.nextUrl.searchParams.get("slug");
  const card = await resolveOgCardData(type, slug);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #f0f9ff 0%, #ffffff 55%, #fff1f2 100%)",
          color: "#0f172a",
          fontFamily: "sans-serif",
        }}
      >
        {/* Üst Marka ve Rozetler */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "16px",
                background: "linear-gradient(135deg, #0284c7, #e11d48)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              BÖ
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
              }}
            >
              <span style={{ fontSize: "24px", fontWeight: 800, color: "#0f172a" }}>
                Büşra Öğretmen
              </span>
              <span style={{ fontSize: "16px", fontWeight: 600, color: "#64748b" }}>
                {card.eyebrow}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: "10px",
              alignItems: "center",
            }}
          >
            {card.badges.slice(0, 3).map((badge) => (
              <div
                key={badge}
                style={{
                  display: "flex",
                  padding: "10px 18px",
                  borderRadius: "999px",
                  backgroundColor: "#ffffff",
                  border: "1px solid #cbd5e1",
                  color: "#0f172a",
                  fontSize: "18px",
                  fontWeight: 700,
                }}
              >
                {badge}
              </div>
            ))}
          </div>
        </div>

        {/* Ana Başlık ve Özet */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "1040px",
          }}
        >
          <div
            style={{
              fontSize: "52px",
              fontWeight: 800,
              lineHeight: 1.15,
              color: "#0f172a",
              letterSpacing: "-0.02em",
            }}
          >
            {card.title}
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: 500,
              lineHeight: 1.45,
              color: "#475569",
            }}
          >
            {card.summary}
          </div>
        </div>

        {/* Alt Bilgi Çubuğu */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #e2e8f0",
            paddingTop: "24px",
            width: "100%",
          }}
        >
          <span
            style={{
              fontSize: "20px",
              fontWeight: 700,
              color: card.accentColor,
            }}
          >
            {card.footerNote}
          </span>
          <span
            style={{
              fontSize: "22px",
              fontWeight: 800,
              color: "#0f172a",
            }}
          >
            ogretmenbusra.com
          </span>
        </div>
      </div>
    ),
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      headers: {
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    },
  );
}
