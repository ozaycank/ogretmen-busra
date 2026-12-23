"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { News, PostStatus } from "@prisma/client";
import {
  AlertTriangle,
  Archive,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  Globe,
  Loader2,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { deleteNews } from "@/app/admin/(protected)/news/actions";

interface AdminNewsTableProps {
  newsList: News[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  initialQuery: string;
  initialStatus?: PostStatus;
}

const STATUS_BADGE: Record<
  PostStatus,
  { label: string; className: string; icon: "globe" | "clock" | "archive" }
> = {
  PUBLISHED: {
    label: "Yayında",
    className: "bg-emerald-100 text-emerald-700 border-emerald-200",
    icon: "globe",
  },
  DRAFT: {
    label: "Taslak",
    className: "bg-amber-100 text-amber-700 border-amber-200",
    icon: "clock",
  },
  ARCHIVED: {
    label: "Arşivlendi",
    className: "bg-slate-100 text-slate-600 border-slate-200",
    icon: "archive",
  },
};

export default function AdminNewsTable({
  newsList,
  totalCount,
  currentPage,
  totalPages,
  pageSize,
  initialQuery,
  initialStatus,
}: AdminNewsTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(initialQuery);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [deletingItem, setDeletingItem] = useState<News | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const updateParams = (
    updates: Record<string, string | undefined>,
    options: { replace?: boolean; resetPage?: boolean } = {},
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("action");
    params.delete("id");

    for (const [key, value] of Object.entries(updates)) {
      if (value && value.trim().length > 0) {
        params.set(key, value.trim());
      } else {
        params.delete(key);
      }
    }

    if (options.resetPage) {
      params.set("page", "1");
    }

    const qs = params.toString();
    const targetUrl = qs ? `${pathname}?${qs}` : pathname;

    if (options.replace) {
      router.replace(targetUrl, { scroll: false });
    } else {
      router.push(targetUrl, { scroll: false });
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      updateParams({ q: value }, { replace: true, resetPage: true });
    }, 350);
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) {
      return;
    }

    const target = deletingItem;
    setFeedback(null);

    startTransition(async () => {
      const res = await deleteNews(target.id);
      if (res.success) {
        setDeletingItem(null);
        setFeedback({
          type: "success",
          text: `"${target.title}" haberi kalıcı olarak silindi.`,
        });
        router.refresh();
      } else {
        setDeletingItem(null);
        setFeedback({
          type: "error",
          text: res.error || "Haber silinemedi.",
        });
      }
    });
  };

  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, totalCount);

  return (
    <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col">
      {feedback && (
        <div
          role="status"
          className={`mx-4 sm:mx-6 mt-4 p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-sm font-bold ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Bildirimi kapat"
            className="p-1 rounded-lg hover:bg-black/5 transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Arama ve Durum Filtresi */}
      <div className="p-4 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row justify-between gap-4 items-center bg-slate-50/50">
        <div className="relative w-full sm:w-96">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Haber başlığı, etiket veya slug ara..."
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                updateParams(
                  { q: undefined },
                  { replace: true, resetPage: true },
                );
              }}
              aria-label="Aramayı temizle"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            aria-label="Haber durumu filtresi"
            value={initialStatus ?? ""}
            onChange={(event) =>
              updateParams(
                { status: event.target.value || undefined },
                { resetPage: true },
              )
            }
            className="w-full sm:w-48 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-sky-500 outline-none"
          >
            <option value="">Tüm Durumlar</option>
            <option value="PUBLISHED">Yayında</option>
            <option value="DRAFT">Taslak</option>
            <option value="ARCHIVED">Arşivlendi</option>
          </select>
        </div>
      </div>

      {/* Tablo */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                Haber Başlığı
              </th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                Durum
              </th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                Görüntülenme
              </th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {newsList.map((item) => {
              const badge = STATUS_BADGE[item.status] ?? STATUS_BADGE.DRAFT;

              return (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <td className="p-4">
                    <p className="font-bold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
                      <Clock size={12} aria-hidden="true" />
                      <span>
                        {new Date(item.createdAt).toLocaleDateString("tr-TR")}
                      </span>
                      <span>•</span>
                      <span className="font-semibold text-slate-600">
                        {item.label}
                      </span>
                    </p>
                  </td>

                  <td className="p-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${badge.className}`}
                    >
                      {badge.icon === "globe" && (
                        <Globe size={12} aria-hidden="true" />
                      )}
                      {badge.icon === "clock" && (
                        <Clock size={12} aria-hidden="true" />
                      )}
                      {badge.icon === "archive" && (
                        <Archive size={12} aria-hidden="true" />
                      )}
                      {badge.label}
                    </span>
                  </td>

                  <td className="p-4 text-slate-600 font-medium">
                    {item.viewCount.toLocaleString("tr-TR")}
                  </td>

                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {item.status === "PUBLISHED" && (
                        <a
                          href={`/haberler/${item.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Canlı Sayfayı Gör"
                          aria-label={`${item.title} haberini yeni sekmede aç`}
                          className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        >
                          <ExternalLink size={17} />
                        </a>
                      )}

                      <Link
                        href={`/admin/news?action=edit&id=${item.id}`}
                        title="Düzenle"
                        aria-label={`${item.title} haberini düzenle`}
                        className="p-2 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"
                      >
                        <Edit3 size={18} />
                      </Link>

                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setDeletingItem(item)}
                        title="Sil"
                        aria-label={`${item.title} haberini sil`}
                        className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {newsList.length === 0 && (
              <tr>
                <td colSpan={4} className="p-10 text-center text-slate-500">
                  Kriterlere uygun haber bulunamadı.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Sayfalama Alt Çubuğu */}
      <div className="px-4 sm:px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs sm:text-sm text-slate-500 font-medium">
          {totalCount > 0 ? (
            <>
              Toplam{" "}
              <span className="font-bold text-slate-800">{totalCount}</span>{" "}
              haberden{" "}
              <span className="font-bold text-slate-800">
                {rangeStart}–{rangeEnd}
              </span>{" "}
              arası gösteriliyor (Sayfa {currentPage} / {totalPages})
            </>
          ) : (
            "Gösterilecek haber bulunmuyor."
          )}
        </p>

        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => updateParams({ page: String(currentPage - 1) })}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={15} aria-hidden="true" />
              Önceki
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => updateParams({ page: String(currentPage + 1) })}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Sonraki
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Silme Onay Modalı */}
      {deletingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-news-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        >
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 mb-4">
              <div className="p-2.5 rounded-xl bg-rose-50">
                <AlertTriangle size={22} aria-hidden="true" />
              </div>
              <h2
                id="delete-news-title"
                className="text-xl font-black text-slate-900"
              >
                Haberi Kalıcı Olarak Sil
              </h2>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              <strong className="text-slate-900">{deletingItem.title}</strong>{" "}
              haberi sistemden kalıcı olarak silinecektir. Bu işlem geri
              alınamaz.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setDeletingItem(null)}
                className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-rose-600 hover:bg-rose-700 transition-colors disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2
                    size={16}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Trash2 size={16} aria-hidden="true" />
                )}
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
