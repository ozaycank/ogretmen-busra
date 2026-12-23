"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type {
  DailyTrafficPoint,
  GradeDownloadPoint,
} from "@/modules/analytics/utils/weekly-traffic.utils";

interface ClientChartProps {
  weeklyTraffic: DailyTrafficPoint[];
  gradeDownloads: GradeDownloadPoint[];
}

const emptySubscribe = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

export default function ClientChart({
  weeklyTraffic,
  gradeDownloads,
}: ClientChartProps) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    getClientMounted,
    getServerMounted,
  );
  const [activeView, setActiveView] = useState<"downloads" | "traffic">(
    "downloads",
  );

  const totalWeeklyVisitors = weeklyTraffic.reduce(
    (sum, item) => sum + item.ziyaretci,
    0,
  );
  const totalDownloads = gradeDownloads.reduce(
    (sum, item) => sum + item.indirme,
    0,
  );

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Analiz grafiği görünümü"
          className="inline-flex p-1 bg-slate-100 rounded-xl w-fit"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === "downloads"}
            onClick={() => setActiveView("downloads")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              activeView === "downloads"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Sınıf Bazlı İndirmeler
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === "traffic"}
            onClick={() => setActiveView("traffic")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              activeView === "traffic"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Son 7 Günlük Ziyaretçi
          </button>
        </div>

        <p className="text-xs font-semibold text-slate-500">
          {activeView === "downloads"
            ? `Toplam Onaylı İndirme: ${totalDownloads.toLocaleString("tr-TR")}`
            : `7 Günlük Toplam Ziyaretçi: ${totalWeeklyVisitors.toLocaleString("tr-TR")}`}
        </p>
      </div>

      <div className="h-80 w-full min-w-0">
        {!isMounted ? (
          <div className="h-80 w-full rounded-2xl bg-slate-50 animate-pulse" />
        ) : activeView === "downloads" ? (
          <ResponsiveContainer width="100%" height={320} minWidth={0}>
            <BarChart
              data={gradeDownloads}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#f1f5f9"
              />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#64748b", fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "none",
                  boxShadow: "0 4px 12px -2px rgb(15 23 42 / 0.12)",
                }}
                labelStyle={{ fontWeight: "bold", color: "#0f172a" }}
              />
              <Bar
                dataKey="indirme"
                name="İndirme"
                fill="#0284c7"
                radius={[8, 8, 0, 0]}
                maxBarSize={44}
              />
              <Bar
                dataKey="goruntulenme"
                name="Görüntülenme"
                fill="#e11d48"
                radius={[8, 8, 0, 0]}
                maxBarSize={44}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height={320} minWidth={0}>
            <AreaChart
              data={weeklyTraffic}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorZiyaretci" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#f1f5f9"
              />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#64748b", fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "none",
                  boxShadow: "0 4px 12px -2px rgb(15 23 42 / 0.12)",
                }}
                labelStyle={{ fontWeight: "bold", color: "#0f172a" }}
              />
              <Area
                type="monotone"
                dataKey="ziyaretci"
                name="Ziyaretçi"
                stroke="#6366f1"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorZiyaretci)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {activeView === "traffic" && totalWeeklyVisitors === 0 && (
        <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5">
          Son 7 gün için kayıtlı günlük trafik verisi bulunamadı. Günlük
          ziyaretçi sayımları Upstash Redis ve günlük senkronizasyon görevi
          üzerinden birikerek burada otomatik görüntülenir.
        </p>
      )}
    </div>
  );
}
