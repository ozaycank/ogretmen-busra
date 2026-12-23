import { Redis } from "@upstash/redis";

import { prisma } from "@/infrastructure/database/prisma";
import {
    formatGradeDownloadSeries,
    getLastNDaysKeys,
    mergeWeeklyTraffic,
    type DailyTrafficPoint,
    type GradeDownloadPoint,
} from "@/modules/analytics/utils/weekly-traffic.utils";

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

        const today = new Date().toISOString().split("T")[0];
        const now = Date.now();

        try {
            const pipeline = redis.pipeline();

            pipeline.zadd("site:online", { score: now, member: ipHash });
            pipeline.pfadd(`site:daily:${today}`, ipHash);
            pipeline.zremrangebyscore("site:online", 0, now - 5 * 60 * 1000);

            await pipeline.exec();
        } catch (error) {
            console.error("Redis tracking error:", error);
        }
    }

    static async getGlobalStats() {
        const today = new Date().toISOString().split("T")[0];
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

        const yesterdayDate = new Date();
        yesterdayDate.setDate(yesterdayDate.getDate() - 1);
        const yesterdayStr = yesterdayDate.toISOString().split("T")[0];

        const yesterdayVisitors = await redis.pfcount(`site:daily:${yesterdayStr}`);

        const lastStat = await prisma.siteStats.findFirst({ orderBy: { date: "desc" } });
        const newTotal = (lastStat?.total || 0) + yesterdayVisitors;

        await prisma.siteStats.create({
            data: {
                date: new Date(),
                online: 0,
                today: 0,
                yesterday: yesterdayVisitors,
                total: newTotal,
            },
        });

        await redis.del(`site:daily:${yesterdayStr}`);

        return { success: true, yesterdayVisitors, newTotal };
    }
}
