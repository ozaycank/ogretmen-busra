import type { GradeLevel } from "@prisma/client";

export interface DailyTrafficPoint {
    date: string;
    name: string;
    ziyaretci: number;
}

export interface SiteStatRow {
    date: Date | string;
    today: number;
    yesterday: number;
}

export interface GradeDownloadPoint {
    grade: GradeLevel;
    name: string;
    indirme: number;
    goruntulenme: number;
    materyalSayisi: number;
}

const MONTHS_TR = [
    "Oca",
    "Şub",
    "Mar",
    "Nis",
    "May",
    "Haz",
    "Tem",
    "Ağu",
    "Eyl",
    "Eki",
    "Kas",
    "Ara",
] as const;

const GRADE_ORDER: readonly { grade: GradeLevel; label: string }[] = [
    { grade: "OKUL_ONCESI", label: "Okul Öncesi" },
    { grade: "SINIF_1", label: "1. Sınıf" },
    { grade: "SINIF_2", label: "2. Sınıf" },
    { grade: "SINIF_3", label: "3. Sınıf" },
    { grade: "SINIF_4", label: "4. Sınıf" },
    { grade: "GENEL", label: "Genel" },
];

export function toUtcDateKey(date: Date): string {
    return date.toISOString().slice(0, 10);
}

export function shiftUtcDateKey(dateKey: string, deltaDays: number): string {
    const parsed = new Date(`${dateKey}T00:00:00.000Z`);
    parsed.setUTCDate(parsed.getUTCDate() + deltaDays);
    return toUtcDateKey(parsed);
}

export function formatShortTrDate(dateKey: string): string {
    const parts = dateKey.split("-");
    const monthIndex = Number.parseInt(parts[1] ?? "1", 10) - 1;
    const day = Number.parseInt(parts[2] ?? "1", 10);
    const monthLabel = MONTHS_TR[monthIndex] ?? "";
    return `${day} ${monthLabel}`.trim();
}

export function getLastNDaysKeys(daysCount: number, now: Date = new Date()): string[] {
    const safeCount = Math.max(1, Math.floor(daysCount));
    const todayKey = toUtcDateKey(now);
    const keys: string[] = [];

    for (let offset = safeCount - 1; offset >= 0; offset -= 1) {
        keys.push(shiftUtcDateKey(todayKey, -offset));
    }

    return keys;
}

/**
 * SiteStats (cron ile yazılan günlük geçmiş) ve Redis (site:daily:YYYY-MM-DD)
 * verilerini tek bir 7 günlük takvim penceresinde birleştirir.
 *
 * syncDailyStats() çalıştığında bir önceki günün ziyaretçisini `yesterday` alanına
 * bugünün tarihiyle yazdığından, `stat.yesterday` değeri `stat.date - 1 gün` üzerine
 * eşlenir; böylece tarih kayması oluşmaz.
 */
export function mergeWeeklyTraffic(params: {
    dateKeys: string[];
    dbRows: SiteStatRow[];
    redisCounts: Record<string, number>;
}): DailyTrafficPoint[] {
    const { dateKeys, dbRows, redisCounts } = params;
    const dbByDate = new Map<string, number>();

    for (const row of dbRows) {
        const rowDate = row.date instanceof Date ? row.date : new Date(row.date);
        if (Number.isNaN(rowDate.getTime())) {
            continue;
        }

        const rowKey = toUtcDateKey(rowDate);
        const prevKey = shiftUtcDateKey(rowKey, -1);

        if (row.today > 0) {
            dbByDate.set(rowKey, Math.max(dbByDate.get(rowKey) ?? 0, row.today));
        }

        if (row.yesterday > 0) {
            dbByDate.set(
                prevKey,
                Math.max(dbByDate.get(prevKey) ?? 0, row.yesterday),
            );
        }
    }

    return dateKeys.map((dateKey) => {
        const fromDb = dbByDate.get(dateKey) ?? 0;
        const fromRedis = Math.max(0, Number(redisCounts[dateKey] ?? 0) || 0);

        return {
            date: dateKey,
            name: formatShortTrDate(dateKey),
            ziyaretci: Math.max(fromDb, fromRedis),
        };
    });
}

export function formatGradeDownloadSeries(
    rows: Array<{
        grade: GradeLevel;
        _sum: { downloadCount: number | null; viewCount: number | null };
        _count: { id: number };
    }>,
): GradeDownloadPoint[] {
    const rowMap = new Map(rows.map((row) => [row.grade, row]));

    return GRADE_ORDER.map(({ grade, label }) => {
        const found = rowMap.get(grade);
        return {
            grade,
            name: label,
            indirme: found?._sum.downloadCount ?? 0,
            goruntulenme: found?._sum.viewCount ?? 0,
            materyalSayisi: found?._count.id ?? 0,
        };
    });
}
