import { NextResponse } from "next/server";

import { getAdSenseAdsTxtLine } from "@/modules/advertising/config/ad-slots";

export function GET() {
  const adsTxtLine = getAdSenseAdsTxtLine();

  if (!adsTxtLine) {
    return new NextResponse("ads.txt henüz yapılandırılmadı.\n", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  return new NextResponse(`${adsTxtLine}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
