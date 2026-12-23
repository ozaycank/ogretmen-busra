import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { Megaphone } from "lucide-react";

import { auth } from "@/auth";
import AdsManagerPanel from "@/modules/advertising/components/AdsManagerPanel";
import {
  AD_SLOT_CONFIG,
  isAdSenseEnabled,
  type AdSlotId,
} from "@/modules/advertising/config/ad-slots";
import {
  getAdvertisingConfigFresh,
  getAdvertisingHistory,
} from "@/modules/advertising/services/advertising.service";

export const metadata: Metadata = {
  title: "Reklam Yönetimi | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAdsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/admin/login");
  }

  if (
    session.user.role !== Role.ADMIN &&
    session.user.role !== Role.MODERATOR
  ) {
    redirect("/");
  }

  const [initialConfig, history] = await Promise.all([
    getAdvertisingConfigFresh(),
    getAdvertisingHistory(25),
  ]);

  const slotEnvStatus: Record<AdSlotId, boolean> = {
    "home-after-latest-materials": Boolean(
      AD_SLOT_CONFIG["home-after-latest-materials"].adsenseSlotId,
    ),
    "materials-after-six": Boolean(
      AD_SLOT_CONFIG["materials-after-six"].adsenseSlotId,
    ),
    "grade-after-six": Boolean(AD_SLOT_CONFIG["grade-after-six"].adsenseSlotId),
    "subject-after-six": Boolean(
      AD_SLOT_CONFIG["subject-after-six"].adsenseSlotId,
    ),
    "news-list-after-first-group": Boolean(
      AD_SLOT_CONFIG["news-list-after-first-group"].adsenseSlotId,
    ),
    "news-detail-before-related": Boolean(
      AD_SLOT_CONFIG["news-detail-before-related"].adsenseSlotId,
    ),
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <Megaphone className="text-rose-600" size={30} aria-hidden="true" />
            Reklam ve Sponsor Yönetimi
          </h1>
          <p className="text-slate-500 mt-1">
            Doğrudan sponsor bannerlarını, yayın takvimlerini, AdSense
            önceliğini ve değişiklik geçmişini yönetin.
          </p>
        </div>
      </div>

      <AdsManagerPanel
        initialConfig={initialConfig}
        history={history}
        adsenseStatus={{
          publisherConfigured: isAdSenseEnabled(),
          slotEnvStatus,
        }}
      />
    </div>
  );
}
