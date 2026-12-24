import { Redis } from "@upstash/redis";

import { prisma } from "@/infrastructure/database/prisma";
import {
    formatGradeDownloadSeries,
    getLastNDaysKeys,
    mergeWeeklyTraffic,
    shiftUtcDateKey,
    toUtcDateKey,
    type DailyTrafficPoint,
    type GradeDownloadPoint,
} from "@/modules/analytics/utils/weekly-traffic.utils";

const DAILY_STATS_REDIS_TTL_SECONDS = 14 * 24 * 60 * 60;

const getRedisClient = () => {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (!url || !token || url.includes("your-upstash-url") || url.includes("placeholder")) {
        console.warn("⚠️ [Analytics] Redis credentials missing or invalid. Analytics running in degraded mode.");
        return null;
    }

    try {
        return new Redis({ url, token });
    } catch (e) {
        console.error("⚠️ [Analytics] Failed to initialize Redis:", e);
        return null;
    }
};

const redis = getRedisClient();

export class AnalyticsService {
    static async trackVisit(ipHash: string) {
        if (!redis) return;

        const today = toUtcDateKey(new Date());
        const dailyKey = `site:daily:${today}`;
        const now = Date.now();

        try {
            const pipeline = redis.pipeline();

            pipeline.zadd("site:online", { score: now, member: ipHash });
            pipeline.pfadd(dailyKey, ipHash);
            pipeline.expire(dailyKey, DAILY_STATS_REDIS_TTL_SECONDS);
            pipeline.zremrangebyscore("site:online", 0, now - 5 * 60 * 1000);

            await pipeline.exec();
        } catch (error) {
            console.error("Redis tracking error:", error);
        }
    }

    static async getGlobalStats() {
        const today = toUtcDateKey(new Date());
        const now = Date.now();

        try {
            let onlineUsers = 1;
            let todayVisitors = 1;

            if (redis) {
                const [online, todayVisits] = await Promise.all([
                    redis.zcount("site:online", now - 5 * 60 * 1000, now),
                    redis.pfcount(`site:daily:${today}`),
                ]);
                onlineUsers = online || 1;
                todayVisitors = todayVisits || 1;
            }

            const dbStats = await prisma.siteStats.findFirst({
                orderBy: { date: "desc" },
            });

            return {
                online: onlineUsers,
                today: todayVisitors,
                yesterday: dbStats?.yesterday || 0,
                total: (dbStats?.total || 0) + todayVisitors,
            };
        } catch (error) {
            console.error("Stats fetch error:", error);
            return { online: 1, today: 1, yesterday: 0, total: 0 };
        }
    }

    static async getWeeklyTraffic(): Promise<DailyTrafficPoint[]> {
        const dateKeys = getLastNDaysKeys(7);

        try {
            const [dbRows, redisCounts] = await Promise.all([
                prisma.siteStats.findMany({
                    orderBy: { date: "desc" },
                    take: 14,
                    select: {
                        date: true,
                        today: true,
                        yesterday: true,
                    },
                }),
                (async () => {
                    const counts: Record<string, number> = {};
                    if (!redis) {
                        return counts;
                    }

                    try {
                        const pipeline = redis.pipeline();
                        for (const key of dateKeys) {
                            pipeline.pfcount(`site:daily:${key}`);
                        }
                        const results = await pipeline.exec<number[]>();
                        dateKeys.forEach((key, index) => {
                            counts[key] = Number(results[index] ?? 0) || 0;
                        });
                    } catch (redisError) {
                        console.error("Weekly Redis stats fetch error:", redisError);
                    }

                    return counts;
                })(),
            ]);

            return mergeWeeklyTraffic({
                dateKeys,
                dbRows,
                redisCounts,
            });
        } catch (error) {
            console.error("Weekly stats fetch error:", error);
            return mergeWeeklyTraffic({
                dateKeys,
                dbRows: [],
                redisCounts: {},
            });
        }
    }

    static async getGradeDownloadStats(): Promise<GradeDownloadPoint[]> {
        try {
            const grouped = await prisma.material.groupBy({
                by: ["grade"],
                where: { status: "APPROVED" },
                _sum: {
                    downloadCount: true,
                    viewCount: true,
                },
                _count: {
                    id: true,
                },
            });

            return formatGradeDownloadSeries(grouped);
        } catch (error) {
            console.error("Grade download stats fetch error:", error);
            return formatGradeDownloadSeries([]);
        }
    }

    static async syncDailyStats() {
        if (!redis) return { success: false, reason: "Redis is not configured." };

        const now = new Date();
        const todayUtc = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
        );
        const yesterdayStr = shiftUtcDateKey(toUtcDateKey(todayUtc), -1);

        const [yesterdayVisitors, existingToday, previousStat] = await Promise.all([
            redis.pfcount(`site:daily:${yesterdayStr}`),
            prisma.siteStats.findUnique({ where: { date: todayUtc } }),
            prisma.siteStats.findFirst({
                where: { date: { lt: todayUtc } },
                orderBy: { date: "desc" },
            }),
        ]);

        const resolvedYesterday = Math.max(
            Number(yesterdayVisitors) || 0,
            existingToday?.yesterday ?? 0,
        );
        const newTotal = (previousStat?.total || 0) + resolvedYesterday;

        await prisma.siteStats.upsert({
            where: { date: todayUtc },
            update: {
                yesterday: resolvedYesterday,
                total: newTotal,
            },
            create: {
                date: todayUtc,
                online: 0,
                today: 0,
                yesterday: resolvedYesterday,
                total: newTotal,
            },
        });

        return {
            success: true,
            date: toUtcDateKey(todayUtc),
            yesterdayVisitors: resolvedYesterday,
            newTotal,
        };
    }
}
