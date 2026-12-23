"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  History,
  ImageIcon,
  LayoutGrid,
  Loader2,
  Megaphone,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";

import {
  resetAdvertisingConfig,
  saveAdvertisingConfig,
  uploadSponsorBannerAction,
} from "@/app/admin/(protected)/ads/actions";
import {
  AD_DELIVERY_MODE_LABELS,
  AD_DELIVERY_MODES,
  AD_SLOT_CONFIG,
  AD_SLOT_IDS,
  isSafeBannerImageSrc,
  resolveSlotRuntime,
  type AdDeliveryMode,
  type AdSlotId,
  type AdvertisingSettingsConfig,
  type SlotScheduleState,
  type SponsorCreative,
} from "@/modules/advertising/config/ad-slots";
import type { AdvertisingHistoryEntry } from "@/modules/advertising/services/advertising.service";

interface AdSenseStatusSummary {
  publisherConfigured: boolean;
  slotEnvStatus: Record<AdSlotId, boolean>;
}

interface AdsManagerPanelProps {
  initialConfig: AdvertisingSettingsConfig;
  history: AdvertisingHistoryEntry[];
  adsenseStatus: AdSenseStatusSummary;
}

const SCHEDULE_BADGE_MAP: Record<
  SlotScheduleState,
  { label: string; className: string }
> = {
  SPONSOR_LIVE: {
    label: "Sponsor Yayında",
    className: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  SPONSOR_SCHEDULED: {
    label: "Zamanlandı",
    className: "bg-indigo-100 text-indigo-700 border-indigo-200",
  },
  SPONSOR_EXPIRED: {
    label: "Süresi Doldu",
    className: "bg-amber-100 text-amber-700 border-amber-200",
  },
  ADSENSE_ONLY: {
    label: "Yalnızca AdSense",
    className: "bg-sky-100 text-sky-700 border-sky-200",
  },
  NO_CREATIVE: {
    label: "Sponsor Bilgisi Eksik",
    className: "bg-rose-100 text-rose-700 border-rose-200",
  },
  DISABLED: {
    label: "Pasif",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

function isoToDatetimeLocal(iso?: string): string {
  if (!iso) {
    return "";
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

function datetimeLocalToIso(localValue: string): string | undefined {
  const trimmed = localValue.trim();
  if (!trimmed) {
    return undefined;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  return parsed.toISOString();
}

function createEmptySponsor(): SponsorCreative {
  return {
    advertiserName: "",
    href: "https://" as `https://${string}`,
    imageSrc: "",
    imageAlt: "",
  };
}

export default function AdsManagerPanel({
  initialConfig,
  history,
  adsenseStatus,
}: AdsManagerPanelProps) {
  const router = useRouter();
  const [config, setConfig] =
    useState<AdvertisingSettingsConfig>(initialConfig);
  const [activeTab, setActiveTab] = useState<"slots" | "history">("slots");
  const [reason, setReason] = useState("");
  const [uploadingSlot, setUploadingSlot] = useState<AdSlotId | null>(null);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const liveSponsorCount = AD_SLOT_IDS.filter(
    (slotId) =>
      resolveSlotRuntime(slotId, config).scheduleState === "SPONSOR_LIVE",
  ).length;

  const enabledSlotCount = AD_SLOT_IDS.filter(
    (slotId) =>
      config.slots[slotId].enabled && config.slots[slotId].mode !== "DISABLED",
  ).length;

  const configuredAdSenseSlots = AD_SLOT_IDS.filter(
    (slotId) => adsenseStatus.slotEnvStatus[slotId],
  ).length;

  const updateSlot = (
    slotId: AdSlotId,
    updater: (
      prev: AdvertisingSettingsConfig["slots"][AdSlotId],
    ) => AdvertisingSettingsConfig["slots"][AdSlotId],
  ) => {
    setConfig((prev) => ({
      slots: {
        ...prev.slots,
        [slotId]: updater(prev.slots[slotId]),
      },
    }));
  };

  const updateSponsorField = <K extends keyof SponsorCreative>(
    slotId: AdSlotId,
    field: K,
    value: SponsorCreative[K],
  ) => {
    updateSlot(slotId, (prev) => ({
      ...prev,
      sponsor: {
        ...(prev.sponsor ?? createEmptySponsor()),
        [field]: value,
      },
    }));
  };

  const handleToggleEnabled = (slotId: AdSlotId, nextEnabled: boolean) => {
    updateSlot(slotId, (prev) => ({
      ...prev,
      enabled: nextEnabled,
      mode: nextEnabled && prev.mode === "DISABLED" ? "SPONSOR_FIRST" : prev.mode,
      sponsor:
        nextEnabled &&
        (prev.mode === "SPONSOR_FIRST" ||
          prev.mode === "SPONSOR_ONLY" ||
          prev.mode === "DISABLED") &&
        !prev.sponsor
          ? createEmptySponsor()
          : prev.sponsor,
    }));
  };

  const handleModeChange = (slotId: AdSlotId, nextMode: AdDeliveryMode) => {
    updateSlot(slotId, (prev) => ({
      ...prev,
      mode: nextMode,
      enabled: nextMode === "DISABLED" ? false : prev.enabled,
      sponsor:
        nextMode === "SPONSOR_FIRST" || nextMode === "SPONSOR_ONLY"
          ? prev.sponsor ?? (prev.enabled ? createEmptySponsor() : null)
          : prev.sponsor,
    }));
  };

  const handleClearSponsor = (slotId: AdSlotId) => {
    updateSlot(slotId, (prev) => ({
      ...prev,
      enabled: prev.mode === "ADSENSE_ONLY" ? prev.enabled : false,
      sponsor: null,
    }));
  };

  const handleBannerUpload = async (slotId: AdSlotId, file: File | null) => {
    if (!file) {
      return;
    }

    if (file.size > 900 * 1024) {
      setFeedback({
        type: "error",
        text: "Banner görseli en fazla 900 KB olabilir. Lütfen sıkıştırılmış PNG, JPG veya WebP yükleyin.",
      });
      return;
    }

    setUploadingSlot(slotId);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadSponsorBannerAction(formData);

      if (res.success) {
        updateSponsorField(slotId, "imageSrc", res.imageUrl);
        setFeedback({
          type: "success",
          text: "Banner görseli Cloudflare R2 üzerine yüklendi. Yayınlamak için değişiklikleri kaydedin.",
        });
      } else {
        setFeedback({
          type: "error",
          text: res.error,
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Görsel yüklenirken beklenmeyen bir hata oluştu.",
      });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSaveAll = () => {
    setFeedback(null);

    startTransition(async () => {
      const res = await saveAdvertisingConfig(config, reason);
      if (res.success) {
        setReason("");
        setFeedback({
          type: "success",
          text: "Reklam ayarları kaydedildi ve canlı site önbelleği güncellendi.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error,
        });
      }
    });
  };

  const handleResetAll = () => {
    const confirmed = window.confirm(
      "Tüm reklam alanlarını pasif ve varsayılan duruma sıfırlamak istediğinize emin misiniz?",
    );
    if (!confirmed) {
      return;
    }

    setFeedback(null);

    startTransition(async () => {
      const res = await resetAdvertisingConfig(reason);
      if (res.success) {
        setReason("");
        setFeedback({
          type: "success",
          text: "Tüm reklam alanları güvenli varsayılan duruma sıfırlandı.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error,
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Özet Kartları */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600">
            <Megaphone size={22} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Yayındaki Sponsor
            </p>
            <p className="text-2xl font-black text-slate-900">
              {liveSponsorCount} / {AD_SLOT_IDS.length}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-sky-50 text-sky-600">
            <LayoutGrid size={22} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Etkin Alanlar
            </p>
            <p className="text-2xl font-black text-slate-900">
              {enabledSlotCount} alan
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex items-center gap-4">
          <div
            className={`p-3 rounded-2xl ${
              adsenseStatus.publisherConfigured
                ? "bg-indigo-50 text-indigo-600"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <ShieldCheck size={22} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Google AdSense Env
            </p>
            <p className="text-sm font-black text-slate-900 mt-0.5">
              {adsenseStatus.publisherConfigured
                ? `Hazır (${configuredAdSenseSlots}/${AD_SLOT_IDS.length} slot)`
                : "Henüz Tanımlanmadı"}
            </p>
          </div>
        </div>
      </div>

      {/* Sekme Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Reklam yönetimi sekmeleri"
          className="inline-flex p-1 bg-slate-200/70 rounded-2xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "slots"}
            onClick={() => setActiveTab("slots")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              activeTab === "slots"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <LayoutGrid size={16} aria-hidden="true" />
            Reklam Alanları ({AD_SLOT_IDS.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "history"}
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              activeTab === "history"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <History size={16} aria-hidden="true" />
            Değişiklik Geçmişi ({history.length})
          </button>
        </div>

        <p className="text-xs font-medium text-slate-500">
          Materyal detay, PDF önizleme ve indirme alanları politika gereği
          reklamsız kalır.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-4 rounded-2xl border flex items-center gap-3 text-sm font-bold ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {activeTab === "slots" ? (
        <div className="space-y-6">
          {AD_SLOT_IDS.map((slotId) => {
            const slotMeta = AD_SLOT_CONFIG[slotId];
            const slotState = config.slots[slotId];
            const resolved = resolveSlotRuntime(slotId, config);
            const badge = SCHEDULE_BADGE_MAP[resolved.scheduleState];
            const showSponsorFields =
              slotState.mode === "SPONSOR_FIRST" ||
              slotState.mode === "SPONSOR_ONLY";
            const sponsor = slotState.sponsor;
            const hasPreviewImage =
              sponsor !== null && isSafeBannerImageSrc(sponsor.imageSrc);

            return (
              <section
                key={slotId}
                className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5"
              >
                {/* Kart Başlığı */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-black text-slate-900">
                        {slotMeta.label}
                      </h2>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {slotId}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">
                      {slotMeta.placement} • Önerilen:{" "}
                      {slotMeta.recommendedDimensions}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      aria-label={`${slotMeta.label} yayın modu`}
                      value={slotState.mode}
                      onChange={(event) =>
                        handleModeChange(
                          slotId,
                          event.target.value as AdDeliveryMode,
                        )
                      }
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-sky-500 outline-none"
                    >
                      {AD_DELIVERY_MODES.map((mode) => (
                        <option key={mode} value={mode}>
                          {AD_DELIVERY_MODE_LABELS[mode]}
                        </option>
                      ))}
                    </select>

                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={slotState.enabled}
                        disabled={slotState.mode === "DISABLED"}
                        onChange={(event) =>
                          handleToggleEnabled(slotId, event.target.checked)
                        }
                        className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                      />
                      Aktif
                    </label>
                  </div>
                </div>

                {/* AdSense Slot Bilgi Satırı */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 px-4 py-2.5 text-xs">
                  <span className="font-semibold text-slate-600">
                    Google AdSense Birimi:{" "}
                    {adsenseStatus.publisherConfigured &&
                    adsenseStatus.slotEnvStatus[slotId] ? (
                      <strong className="text-emerald-700">
                        Ortam değişkeni tanımlı
                      </strong>
                    ) : (
                      <strong className="text-slate-500">
                        Tanımlı değil (boşta gizlenir)
                      </strong>
                    )}
                  </span>

                  {showSponsorFields && sponsor && (
                    <button
                      type="button"
                      onClick={() => handleClearSponsor(slotId)}
                      className="inline-flex items-center gap-1.5 font-bold text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Sponsoru Temizle
                    </button>
                  )}
                </div>

                {/* Sponsor Formu */}
                {showSponsorFields && (
                  <>
                    {!sponsor ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-5 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/40">
                        <p className="text-sm text-slate-500">
                          Bu yerleşim için henüz doğrudan sponsor bannerı
                          tanımlanmadı.
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            updateSlot(slotId, (prev) => ({
                              ...prev,
                              sponsor: createEmptySponsor(),
                            }))
                          }
                          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
                        >
                          Sponsor Banner Ekle
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1.5">
                              Sponsor / Marka Adı
                            </label>
                            <input
                              type="text"
                              value={sponsor.advertiserName}
                              onChange={(event) =>
                                updateSponsorField(
                                  slotId,
                                  "advertiserName",
                                  event.target.value,
                                )
                              }
                              placeholder="Örn: X Eğitim Yayıncılık"
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1.5">
                              Hedef URL (https://)
                            </label>
                            <input
                              type="url"
                              value={sponsor.href}
                              onChange={(event) =>
                                updateSponsorField(
                                  slotId,
                                  "href",
                                  event.target.value as `https://${string}`,
                                )
                              }
                              placeholder="https://ornekmarka.com"
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1.5">
                              Banner Görsel Yolu (/ads/... veya R2 URL)
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={sponsor.imageSrc}
                                onChange={(event) =>
                                  updateSponsorField(
                                    slotId,
                                    "imageSrc",
                                    event.target.value,
                                  )
                                }
                                placeholder="/ads/banner.webp veya https://r2.ogretmenbusra.com/ads/..."
                                className="flex-1 min-w-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                              />
                              <label className="inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors">
                                {uploadingSlot === slotId ? (
                                  <Loader2
                                    size={15}
                                    className="animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Upload size={15} aria-hidden="true" />
                                )}
                                Yükle
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  disabled={uploadingSlot !== null}
                                  onChange={(event) => {
                                    const selected =
                                      event.target.files?.[0] ?? null;
                                    event.target.value = "";
                                    void handleBannerUpload(slotId, selected);
                                  }}
                                  className="sr-only"
                                />
                              </label>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1">
                              PNG, JPG veya WebP • Maks. 900 KB • Önerilen 1200 x
                              300 px
                            </p>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-600 mb-1.5">
                              Görsel Alt Metni (Erişilebilirlik)
                            </label>
                            <input
                              type="text"
                              value={sponsor.imageAlt}
                              onChange={(event) =>
                                updateSponsorField(
                                  slotId,
                                  "imageAlt",
                                  event.target.value,
                                )
                              }
                              placeholder="Örn: X Eğitim 2027 İlkokul Setleri"
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mb-1.5">
                              <Calendar size={13} aria-hidden="true" />
                              Yayın Başlangıç Tarihi (Opsiyonel)
                            </label>
                            <input
                              type="datetime-local"
                              value={isoToDatetimeLocal(sponsor.startsAt)}
                              onChange={(event) =>
                                updateSponsorField(
                                  slotId,
                                  "startsAt",
                                  datetimeLocalToIso(event.target.value),
                                )
                              }
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                            />
                          </div>

                          <div>
                            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mb-1.5">
                              <Calendar size={13} aria-hidden="true" />
                              Yayın Bitiş Tarihi (Opsiyonel)
                            </label>
                            <input
                              type="datetime-local"
                              value={isoToDatetimeLocal(sponsor.endsAt)}
                              onChange={(event) =>
                                updateSponsorField(
                                  slotId,
                                  "endsAt",
                                  datetimeLocalToIso(event.target.value),
                                )
                              }
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                            />
                          </div>
                        </div>

                        {/* Canlı Banner Önizleme */}
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                              <ImageIcon size={14} aria-hidden="true" />
                              Banner Önizleme
                            </span>
                            {sponsor.href.startsWith("https://") &&
                              sponsor.href.length > 10 && (
                                <a
                                  href={sponsor.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:underline"
                                >
                                  Hedef bağlantıyı test et
                                  <ExternalLink size={12} aria-hidden="true" />
                                </a>
                              )}
                          </div>

                          {hasPreviewImage ? (
                            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
                              <p className="mb-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                                Sponsorlu içerik
                              </p>
                              <Image
                                src={sponsor.imageSrc.trim()}
                                alt={sponsor.imageAlt || "Banner önizleme"}
                                width={1200}
                                height={300}
                                sizes="(max-width: 768px) 100vw, 900px"
                                className="h-auto w-full rounded-lg object-contain"
                              />
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400">
                              Önizleme için geçerli bir /ads/... yolu girin veya
                              R2&apos;ye görsel yükleyin.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>
            );
          })}

          {/* Kaydetme Çubuğu */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-4">
            <div className="flex-1">
              <label
                htmlFor="ads-change-reason"
                className="block text-xs font-bold text-slate-600 mb-1.5"
              >
                Değişiklik Notu (Geçmiş kaydı için opsiyonel)
              </label>
              <input
                id="ads-change-reason"
                type="text"
                maxLength={255}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Örn: Ocak ayı yayınevi bannerı eklendi"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={isPending}
                onClick={handleResetAll}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                <RotateCcw size={16} aria-hidden="true" />
                Varsayılana Sıfırla
              </button>

              <button
                type="button"
                disabled={isPending}
                onClick={handleSaveAll}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors shadow-sm disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2
                    size={16}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save size={16} aria-hidden="true" />
                )}
                Tüm Değişiklikleri Kaydet
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h2 className="text-lg font-black text-slate-900">
              Reklam Değişiklik Geçmişi
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              SettingHistory tablosuna kaydedilen son 25 reklam yapılandırma
              güncellemesi.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">
                      {entry.changedByName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                      {entry.changedByRole}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{entry.reason}</p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <p className="text-xs font-bold text-sky-700">
                    Etkin Alan: {entry.previousActiveCount} →{" "}
                    {entry.nextActiveCount}
                  </p>
                  <time className="text-xs text-slate-400">
                    {new Date(entry.createdAt).toLocaleString("tr-TR")}
                  </time>
                </div>
              </div>
            ))}

            {history.length === 0 && (
              <div className="p-10 text-center text-sm text-slate-500">
                Henüz kaydedilmiş bir reklam yapılandırma değişikliği bulunmuyor.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
