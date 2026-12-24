import { NextResponse } from "next/server";

import { logger } from "@/infrastructure/logger";
import { AnalyticsService } from "@/modules/analytics/services/analytics.service";
import {
    hasConfiguredCronSecret,
    isAuthorizedCronHeader,
} from "@/modules/analytics/utils/weekly-traffic.utils";

// Sadece yetkili cron servislerinin tetikleyebilmesi için fail-closed güvenlik
export async function GET(req: Request) {
    const secrets = {
        cronSecret: process.env.CRON_SECRET,
        cronSecretKey: process.env.CRON_SECRET_KEY,
    };

    if (!hasConfiguredCronSecret(secrets)) {
        logger.warn("Cron secret environment variable is not configured.");
        return NextResponse.json(
            { error: "Cron service not configured" },
            { status: 503 },
        );
    }

    const authHeader = req.headers.get("authorization");

    if (!isAuthorizedCronHeader(authHeader, secrets)) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        const result = await AnalyticsService.syncDailyStats();
        logger.info(result, "Günlük istatistik senkronizasyonu tamamlandı.");
        return NextResponse.json(result);
    } catch (error) {
        logger.error({ err: error }, "İstatistik senkronizasyonu başarısız.");
        return NextResponse.json({ error: "Sync failed" }, { status: 500 });
    }
}
