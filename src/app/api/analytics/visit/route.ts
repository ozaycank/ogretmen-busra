import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

import { AnalyticsService } from "@/modules/analytics/services/analytics.service";

const BOT_USER_AGENT_PATTERN =
    /bot|crawler|spider|slurp|headless|lighthouse|pingdom|uptimerobot|curl|wget/i;

export async function POST(req: NextRequest) {
    const userAgent = req.headers.get("user-agent") ?? "";

    // Otomatik tarayıcı ve sağlık kontrolü botlarını ziyaretçi sayacına dahil etme.
    if (BOT_USER_AGENT_PATTERN.test(userAgent)) {
        return new NextResponse(null, {
            status: 204,
            headers: {
                "Cache-Control": "no-store",
            },
        });
    }

    const ip =
        req.headers.get("cf-connecting-ip") ||
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "127.0.0.1";

    const ipHash = crypto.createHash("sha256").update(ip).digest("hex");

    await AnalyticsService.trackVisit(ipHash);

    return new NextResponse(null, {
        status: 204,
        headers: {
            "Cache-Control": "no-store",
        },
    });
}
