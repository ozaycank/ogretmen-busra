import { describe, expect, it } from "vitest";

import {
    formatGradeDownloadSeries,
    getLastNDaysKeys,
    hasConfiguredCronSecret,
    isAuthorizedCronHeader,
    mergeWeeklyTraffic,
} from "./weekly-traffic.utils";

describe("weekly-traffic analytics utilities", () => {
    it("generates 7 consecutive UTC date keys ending at reference date", () => {
        const keys = getLastNDaysKeys(7, new Date("2026-12-22T09:30:00.000Z"));
        expect(keys).toEqual([
            "2026-12-16",
            "2026-12-17",
            "2026-12-18",
            "2026-12-19",
            "2026-12-20",
            "2026-12-21",
            "2026-12-22",
        ]);
    });

    it("merges SiteStats yesterday offset with live Redis daily counts", () => {
        const dateKeys = [
            "2026-12-20",
            "2026-12-21",
            "2026-12-22",
        ];

        const merged = mergeWeeklyTraffic({
            dateKeys,
            dbRows: [
                {
                    date: new Date("2026-12-21T00:00:00.000Z"),
                    today: 0,
                    yesterday: 140,
                },
                {
                    date: new Date("2026-12-22T00:00:00.000Z"),
                    today: 0,
                    yesterday: 185,
                },
            ],
            redisCounts: {
                "2026-12-21": 120,
                "2026-12-22": 95,
            },
        });

        expect(merged).toEqual([
            { date: "2026-12-20", name: "20 Ara", ziyaretci: 140 },
            { date: "2026-12-21", name: "21 Ara", ziyaretci: 185 },
            { date: "2026-12-22", name: "22 Ara", ziyaretci: 95 },
        ]);
    });

    it("formats all 6 grade levels in canonical order with zero fallback", () => {
        const series = formatGradeDownloadSeries([
            {
                grade: "SINIF_3",
                _sum: { downloadCount: 410, viewCount: 1200 },
                _count: { id: 52 },
            },
            {
                grade: "OKUL_ONCESI",
                _sum: { downloadCount: 250, viewCount: 800 },
                _count: { id: 30 },
            },
        ]);

        expect(series).toHaveLength(6);
        expect(series[0]).toEqual({
            grade: "OKUL_ONCESI",
            name: "Okul Öncesi",
            indirme: 250,
            goruntulenme: 800,
            materyalSayisi: 30,
        });
        expect(series[1]).toEqual({
            grade: "SINIF_1",
            name: "1. Sınıf",
            indirme: 0,
            goruntulenme: 0,
            materyalSayisi: 0,
        });
        expect(series[3].indirme).toBe(410);
        expect(series[5].name).toBe("Genel");
    });

    it("authorizes cron headers fail-closed across CRON_SECRET and CRON_SECRET_KEY", () => {
        expect(hasConfiguredCronSecret({})).toBe(false);
        expect(
            isAuthorizedCronHeader("Bearer undefined", {}),
        ).toBe(false);

        const secrets = {
            cronSecret: "vercel-cron-secret-123",
            cronSecretKey: "legacy-cron-key-456",
        };

        expect(hasConfiguredCronSecret(secrets)).toBe(true);
        expect(
            isAuthorizedCronHeader("Bearer vercel-cron-secret-123", secrets),
        ).toBe(true);
        expect(
            isAuthorizedCronHeader("Bearer legacy-cron-key-456", secrets),
        ).toBe(true);
        expect(
            isAuthorizedCronHeader("Bearer wrong-secret", secrets),
        ).toBe(false);
        expect(
            isAuthorizedCronHeader("vercel-cron-secret-123", secrets),
        ).toBe(false);
        expect(isAuthorizedCronHeader(null, secrets)).toBe(false);
    });
});
