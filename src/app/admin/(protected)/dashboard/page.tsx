import { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";

import AnalyticsChartWrapper from "@/modules/analytics/components/AnalyticsChartWrapper";
import StatCards from "@/modules/analytics/components/StatCards";
import PendingQueue from "@/modules/moderation/components/PendingQueue";

export const metadata: Metadata = {
  title: "Admin Dashboard | Büşra Öğretmen",
};

export default function AdminDashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
          Dashboard
        </h1>
        <p className="text-slate-500 mt-1">
          Sistem istatistikleri ve onay bekleyen materyaller.
        </p>
      </div>

      {/* 1. İstatistik Kartları (Parallel Fetching) */}
      <Suspense fallback={<SkeletonArea height="h-32" />}>
        <StatCards />
      </Suspense>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
        {/* 2. Grafik Alanı (2 Sütun Kaplar; min-w-0 Recharts grid ölçümü için gereklidir) */}
        <div className="xl:col-span-2 min-w-0 bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-6">
            İndirme ve Trafik Analizi
          </h2>
          <Suspense fallback={<SkeletonArea height="h-80" />}>
            <AnalyticsChartWrapper />
          </Suspense>
        </div>

        {/* 3. Onay Bekleyenler Tablosu (1 Sütun Kaplar) */}
        <div className="xl:col-span-1 min-w-0 bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-slate-900">
              Onay Bekleyenler
            </h2>
          </div>
          <Suspense fallback={<SkeletonArea height="h-80" />}>
            <PendingQueue />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

// Genel Skeleton Bileşeni
function SkeletonArea({ height }: { height: string }) {
  return (
    <div
      className={`w-full ${height} bg-slate-100 rounded-2xl flex items-center justify-center animate-pulse`}
    >
      <Loader2 className="animate-spin text-slate-300" size={32} />
    </div>
  );
}
