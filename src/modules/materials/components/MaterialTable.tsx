"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type {
  ContentCategory,
  FileStatus,
  GradeLevel,
  Material,
  SubjectType,
} from "@prisma/client";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Filter,
  Loader2,
  MoreVertical,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";

import {
  bulkUpdateStatus,
  deleteMaterial,
  exportMaterialsCsv,
  updateMaterial,
  updateMaterialStatus,
} from "@/app/admin/(protected)/materials/actions";
import {
  CATEGORY_LABELS,
  CATEGORY_VALUES,
  FILE_STATUS_LABELS,
  FILE_STATUS_VALUES,
  getVisiblePageNumbers,
  GRADE_LABELS,
  GRADE_VALUES,
  SUBJECT_LABELS,
  SUBJECT_VALUES,
  type AdminMaterialFilters,
} from "@/modules/materials/utils/admin-materials.utils";
import { formatSubject } from "@/shared/constants/curriculum";

interface MaterialTableProps {
  materials: Material[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  initialFilters: AdminMaterialFilters;
}

interface EditFormState {
  title: string;
  description: string;
  authorName: string;
  grade: GradeLevel;
  subject: SubjectType;
  category: ContentCategory;
  status: FileStatus;
}

interface OpenMenuState {
  material: Material;
  top: number;
  left: number;
}

const statusColors: Record<FileStatus, string> = {
  UPLOAD_PENDING: "bg-amber-100 text-amber-700 border-amber-200",
  PROCESSING: "bg-blue-100 text-blue-700 border-blue-200",
  APPROVED: "bg-emerald-100 text-emerald-700 border-emerald-200",
  REJECTED: "bg-rose-100 text-rose-700 border-rose-200",
  ORPHANED: "bg-slate-100 text-slate-700 border-slate-200",
};

export default function MaterialTable({
  materials,
  totalCount,
  currentPage,
  totalPages,
  pageSize,
  initialFilters,
}: MaterialTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isPending, startTransition] = useTransition();
  const [isExporting, setIsExporting] = useState(false);

  const [searchInput, setSearchInput] = useState(initialFilters.q ?? "");
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isFilterOpen, setIsFilterOpen] = useState(
    Boolean(
      initialFilters.status ||
        initialFilters.grade ||
        initialFilters.category ||
        initialFilters.subject,
    ),
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [openMenu, setOpenMenu] = useState<OpenMenuState | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [editForm, setEditForm] = useState<EditFormState | null>(null);
  const [editError, setEditError] = useState<string>("");

  const [deletingMaterial, setDeletingMaterial] = useState<Material | null>(
    null,
  );

  // Yalnızca mevcut sayfada görünen materyallerin seçili ID'lerini aktif tut
  const visibleIds = useMemo(
    () => new Set(materials.map((item) => item.id)),
    [materials],
  );

  const visibleSelectedIds = useMemo(
    () => Array.from(selectedIds).filter((id) => visibleIds.has(id)),
    [selectedIds, visibleIds],
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (initialFilters.status) count += 1;
    if (initialFilters.grade) count += 1;
    if (initialFilters.category) count += 1;
    if (initialFilters.subject) count += 1;
    return count;
  }, [initialFilters]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!openMenu) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
      }
    };

    const handleCloseOnViewportChange = () => {
      setOpenMenu(null);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleCloseOnViewportChange, true);
    window.addEventListener("resize", handleCloseOnViewportChange);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleCloseOnViewportChange, true);
      window.removeEventListener("resize", handleCloseOnViewportChange);
    };
  }, [openMenu]);

  const navigateWithParams = (
    updates: Record<string, string | undefined>,
    options: { replace?: boolean; resetPage?: boolean } = {},
  ) => {
    const params = new URLSearchParams(searchParams.toString());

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

    const queryString = params.toString();
    const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;

    if (options.replace) {
      router.replace(targetUrl, { scroll: false });
    } else {
      router.push(targetUrl, { scroll: false });
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      navigateWithParams({ q: value }, { replace: true, resetPage: true });
    }, 350);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    navigateWithParams({ q: undefined }, { replace: true, resetPage: true });
  };

  const handleClearAllFilters = () => {
    setSearchInput("");
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    router.push(pathname, { scroll: false });
  };

  const handlePageChange = (targetPage: number) => {
    if (targetPage < 1 || targetPage > totalPages || targetPage === currentPage) {
      return;
    }

    setOpenMenu(null);
    setSelectedIds(new Set());
    navigateWithParams({ page: String(targetPage) });
  };

  const handleStatusChange = (id: string, newStatus: FileStatus) => {
    setOpenMenu(null);
    setFeedback(null);

    startTransition(async () => {
      const res = await updateMaterialStatus(id, newStatus);
      if (res.success) {
        setFeedback({
          type: "success",
          text: `Materyal durumu "${FILE_STATUS_LABELS[newStatus]}" olarak güncellendi.`,
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Durum güncellenemedi.",
        });
      }
    });
  };

  const handleBulkStatus = (newStatus: FileStatus) => {
    if (visibleSelectedIds.length === 0) {
      return;
    }

    const label = newStatus === "APPROVED" ? "onaylamak" : "reddetmek";
    const confirmed = window.confirm(
      `Seçili ${visibleSelectedIds.length} materyali ${label} istediğinize emin misiniz?`,
    );

    if (!confirmed) {
      return;
    }

    setFeedback(null);

    startTransition(async () => {
      const res = await bulkUpdateStatus(visibleSelectedIds, newStatus);
      if (res.success) {
        setSelectedIds(new Set());
        setFeedback({
          type: "success",
          text: `${visibleSelectedIds.length} materyal "${FILE_STATUS_LABELS[newStatus]}" durumuna alındı.`,
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Toplu işlem başarısız oldu.",
        });
      }
    });
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    setFeedback(null);

    try {
      const res = await exportMaterialsCsv({
        q: initialFilters.q,
        status: initialFilters.status,
        grade: initialFilters.grade,
        category: initialFilters.category,
        subject: initialFilters.subject,
      });

      if (!res.success) {
        setFeedback({
          type: "error",
          text: res.error || "Dışa aktarma başarısız oldu.",
        });
        return;
      }

      const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8;" });
      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = res.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(downloadUrl);

      setFeedback({
        type: "success",
        text: `${res.count} materyal CSV olarak dışa aktarıldı.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Dışa aktarma sırasında beklenmeyen bir hata oluştu.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const openRowMenu = (
    event: React.MouseEvent<HTMLButtonElement>,
    material: Material,
  ) => {
    if (openMenu?.material.id === material.id) {
      setOpenMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 224;
    const menuEstimatedHeight = 260;

    const left = Math.max(
      12,
      Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12),
    );
    const fitsBelow = rect.bottom + menuEstimatedHeight + 12 <= window.innerHeight;
    const top = fitsBelow
      ? rect.bottom + 6
      : Math.max(12, rect.top - menuEstimatedHeight - 6);

    setOpenMenu({ material, top, left });
  };

  const startEditing = (material: Material) => {
    setOpenMenu(null);
    setEditError("");
    setEditingMaterial(material);
    setEditForm({
      title: material.title,
      description: material.description ?? "",
      authorName: material.authorName,
      grade: material.grade,
      subject: material.subject,
      category: material.category,
      status: material.status,
    });
  };

  const handleSaveEdit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingMaterial || !editForm) {
      return;
    }

    setEditError("");
    setFeedback(null);

    startTransition(async () => {
      const res = await updateMaterial(editingMaterial.id, {
        title: editForm.title,
        description: editForm.description,
        authorName: editForm.authorName,
        grade: editForm.grade,
        subject: editForm.subject,
        category: editForm.category,
        status: editForm.status,
      });

      if (res.success) {
        setEditingMaterial(null);
        setEditForm(null);
        setFeedback({
          type: "success",
          text: "Materyal bilgileri güncellendi.",
        });
        router.refresh();
      } else {
        setEditError(res.error || "Materyal güncellenemedi.");
      }
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingMaterial) {
      return;
    }

    const target = deletingMaterial;
    setFeedback(null);

    startTransition(async () => {
      const res = await deleteMaterial(target.id);
      if (res.success) {
        setDeletingMaterial(null);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(target.id);
          return next;
        });
        setFeedback({
          type: "success",
          text: `"${target.title}" kalıcı olarak silindi.`,
        });
        router.refresh();
      } else {
        setDeletingMaterial(null);
        setFeedback({
          type: "error",
          text: res.error || "Materyal silinemedi.",
        });
      }
    });
  };

  const toggleSelectAll = () => {
    if (
      materials.length > 0 &&
      visibleSelectedIds.length === materials.length
    ) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(materials.map((item) => item.id)));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, totalCount);
  const pageNumbers = getVisiblePageNumbers(currentPage, totalPages);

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
            className="p-1 rounded-lg hover:bg-black/5 transition-colors"
            aria-label="Bildirimi kapat"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Üst Araç Çubuğu */}
      <div className="p-4 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row justify-between gap-4 items-center bg-slate-50/50">
        <div className="relative w-full sm:w-96">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            placeholder="Dosya adı, yazar veya ID ara..."
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Aramayı temizle"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
          {visibleSelectedIds.length > 0 && (
            <div className="flex items-center gap-2 mr-1 bg-slate-900 text-white px-3 py-1.5 rounded-xl">
              <span className="text-xs font-bold">
                {visibleSelectedIds.length} seçili
              </span>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleBulkStatus("APPROVED")}
                className="p-1.5 text-emerald-400 hover:bg-emerald-500/20 rounded-lg transition-colors disabled:opacity-50"
                title="Seçilenleri Onayla"
                aria-label="Seçilenleri Onayla"
              >
                <CheckCircle2 size={17} />
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleBulkStatus("REJECTED")}
                className="p-1.5 text-rose-400 hover:bg-rose-500/20 rounded-lg transition-colors disabled:opacity-50"
                title="Seçilenleri Reddet"
                aria-label="Seçilenleri Reddet"
              >
                <XCircle size={17} />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsFilterOpen((prev) => !prev)}
            aria-expanded={isFilterOpen}
            className={`flex items-center gap-2 px-4 py-2.5 border rounded-xl text-sm font-bold transition-colors ${
              isFilterOpen || activeFilterCount > 0
                ? "bg-sky-50 border-sky-200 text-sky-700"
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Filter size={16} aria-hidden="true" />
            Filtrele
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-xs font-black rounded-full bg-sky-600 text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={isExporting || totalCount === 0}
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isExporting ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <Download size={16} aria-hidden="true" />
            )}
            Dışa Aktar
          </button>
        </div>
      </div>

      {/* Açılır Filtre Paneli */}
      {isFilterOpen && (
        <div className="p-4 sm:p-6 border-b border-slate-200 bg-slate-50/80 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="filter-status"
                className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5"
              >
                Durum
              </label>
              <select
                id="filter-status"
                value={initialFilters.status ?? ""}
                onChange={(event) =>
                  navigateWithParams(
                    { status: event.target.value || undefined },
                    { resetPage: true },
                  )
                }
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="">Tüm Durumlar</option>
                {FILE_STATUS_VALUES.map((statusValue) => (
                  <option key={statusValue} value={statusValue}>
                    {FILE_STATUS_LABELS[statusValue]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-grade"
                className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5"
              >
                Sınıf
              </label>
              <select
                id="filter-grade"
                value={initialFilters.grade ?? ""}
                onChange={(event) =>
                  navigateWithParams(
                    { grade: event.target.value || undefined },
                    { resetPage: true },
                  )
                }
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="">Tüm Sınıflar</option>
                {GRADE_VALUES.map((gradeValue) => (
                  <option key={gradeValue} value={gradeValue}>
                    {GRADE_LABELS[gradeValue]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-category"
                className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5"
              >
                Kategori
              </label>
              <select
                id="filter-category"
                value={initialFilters.category ?? ""}
                onChange={(event) =>
                  navigateWithParams(
                    { category: event.target.value || undefined },
                    { resetPage: true },
                  )
                }
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="">Tüm Kategoriler</option>
                {CATEGORY_VALUES.map((categoryValue) => (
                  <option key={categoryValue} value={categoryValue}>
                    {CATEGORY_LABELS[categoryValue]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-subject"
                className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5"
              >
                Ders
              </label>
              <select
                id="filter-subject"
                value={initialFilters.subject ?? ""}
                onChange={(event) =>
                  navigateWithParams(
                    { subject: event.target.value || undefined },
                    { resetPage: true },
                  )
                }
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:ring-2 focus:ring-sky-500 outline-none"
              >
                <option value="">Tüm Dersler</option>
                {SUBJECT_VALUES.map((subjectValue) => (
                  <option key={subjectValue} value={subjectValue}>
                    {SUBJECT_LABELS[subjectValue]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(activeFilterCount > 0 || initialFilters.q) && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 px-3 py-1.5 rounded-lg hover:bg-rose-50 transition-colors"
              >
                <X size={14} aria-hidden="true" />
                Tüm Filtreleri Temizle
              </button>
            </div>
          )}
        </div>
      )}

      {/* Aktif Arama / Filtre Etiketleri */}
      {(initialFilters.q || activeFilterCount > 0) && (
        <div className="px-4 sm:px-6 py-2.5 bg-sky-50/40 border-b border-slate-100 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-500">Aktif Filtreler:</span>
          {initialFilters.q && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700 hover:border-rose-300"
            >
              Arama: &quot;{initialFilters.q}&quot;
              <X size={12} aria-hidden="true" />
            </button>
          )}
          {initialFilters.status && (
            <button
              type="button"
              onClick={() =>
                navigateWithParams({ status: undefined }, { resetPage: true })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700 hover:border-rose-300"
            >
              Durum: {FILE_STATUS_LABELS[initialFilters.status]}
              <X size={12} aria-hidden="true" />
            </button>
          )}
          {initialFilters.grade && (
            <button
              type="button"
              onClick={() =>
                navigateWithParams({ grade: undefined }, { resetPage: true })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700 hover:border-rose-300"
            >
              Sınıf: {GRADE_LABELS[initialFilters.grade]}
              <X size={12} aria-hidden="true" />
            </button>
          )}
          {initialFilters.category && (
            <button
              type="button"
              onClick={() =>
                navigateWithParams({ category: undefined }, { resetPage: true })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700 hover:border-rose-300"
            >
              Kategori: {CATEGORY_LABELS[initialFilters.category]}
              <X size={12} aria-hidden="true" />
            </button>
          )}
          {initialFilters.subject && (
            <button
              type="button"
              onClick={() =>
                navigateWithParams({ subject: undefined }, { resetPage: true })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold text-slate-700 hover:border-rose-300"
            >
              Ders: {SUBJECT_LABELS[initialFilters.subject]}
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Tablo */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 w-12 text-center">
                <input
                  type="checkbox"
                  aria-label="Sayfadaki tüm materyalleri seç"
                  checked={
                    materials.length > 0 &&
                    visibleSelectedIds.length === materials.length
                  }
                  onChange={toggleSelectAll}
                  className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
              </th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                Materyal &amp; Yazar
              </th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                Sınıf &amp; Kategori
              </th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                Durum
              </th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                Tarih
              </th>
              <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {materials.map((item) => (
              <tr
                key={item.id}
                className="hover:bg-slate-50/80 transition-colors"
              >
                <td className="p-4 text-center">
                  <input
                    type="checkbox"
                    aria-label={`${item.title} materyalini seç`}
                    checked={selectedIds.has(item.id)}
                    onChange={() => toggleSelect(item.id)}
                    className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                </td>
                <td className="p-4">
                  <div className="flex flex-col">
                    <span className="font-bold text-slate-900 text-sm">
                      {item.title}
                    </span>
                    <span className="text-xs text-slate-500">
                      {item.authorName} •{" "}
                      {(item.fileSize / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                </td>
                <td className="p-4">
                  <div className="flex flex-col">
                    <span className="font-medium text-slate-700 text-sm">
                      {GRADE_LABELS[item.grade] ?? item.grade.replace("_", " ")}
                    </span>
                    <span className="text-xs text-slate-500">
                      {CATEGORY_LABELS[item.category] ??
                        item.category.replace(/_/g, " ")}{" "}
                      • {formatSubject(item.subject)}
                    </span>
                  </div>
                </td>
                <td className="p-4">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${statusColors[item.status]}`}
                  >
                    {item.status}
                  </span>
                </td>
                <td className="p-4 text-sm text-slate-600 whitespace-nowrap">
                  {new Date(item.createdAt).toLocaleDateString("tr-TR")}
                </td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {item.status === "UPLOAD_PENDING" && (
                      <>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleStatusChange(item.id, "APPROVED")}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Onayla"
                          aria-label={`${item.title} materyalini onayla`}
                        >
                          <CheckCircle2 size={18} />
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleStatusChange(item.id, "REJECTED")}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Reddet"
                          aria-label={`${item.title} materyalini reddet`}
                        >
                          <XCircle size={18} />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={(event) => openRowMenu(event, item)}
                      aria-haspopup="menu"
                      aria-expanded={openMenu?.material.id === item.id}
                      aria-label={`${item.title} işlemleri`}
                      className={`p-1.5 rounded-lg transition-colors ${
                        openMenu?.material.id === item.id
                          ? "bg-slate-200 text-slate-900"
                          : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                      }`}
                    >
                      <MoreVertical size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {materials.length === 0 && (
              <tr>
                <td colSpan={6} className="p-10 text-center text-slate-500">
                  Aranan kriterlere uygun materyal bulunamadı.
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
              materyalden{" "}
              <span className="font-bold text-slate-800">
                {rangeStart}–{rangeEnd}
              </span>{" "}
              arası gösteriliyor (Sayfa {currentPage} / {totalPages})
            </>
          ) : (
            "Gösterilecek materyal bulunmuyor."
          )}
        </p>

        {totalPages > 1 && (
          <nav
            aria-label="Materyal sayfaları"
            className="flex items-center gap-1.5"
          >
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={15} aria-hidden="true" />
              Önceki
            </button>

            {pageNumbers.map((entry, idx) =>
              entry === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 text-xs font-bold text-slate-400"
                >
                  ...
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  onClick={() => handlePageChange(entry)}
                  aria-current={entry === currentPage ? "page" : undefined}
                  className={`min-w-9 h-9 px-2.5 rounded-xl text-xs font-bold transition-colors ${
                    entry === currentPage
                      ? "bg-slate-900 text-white shadow-sm"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {entry}
                </button>
              ),
            )}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Sonraki
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>

      {/* Satır İşlem Menüsü (Fixed konumlandırma: tablo kırpmasını önler) */}
      {openMenu && (
        <div
          ref={menuRef}
          role="menu"
          style={{ top: openMenu.top, left: openMenu.left }}
          className="fixed z-50 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/15"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => startEditing(openMenu.material)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors"
          >
            <Edit3 size={16} aria-hidden="true" />
            Düzenle
          </button>

          <Link
            role="menuitem"
            href={`/admin/materials/pending/${openMenu.material.id}`}
            onClick={() => setOpenMenu(null)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <Eye size={16} aria-hidden="true" />
            İncele / Önizle
          </Link>

          {openMenu.material.status === "APPROVED" && (
            <a
              role="menuitem"
              href={`/materyal/${openMenu.material.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpenMenu(null)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <ExternalLink size={16} aria-hidden="true" />
              Canlı Sayfayı Gör
            </a>
          )}

          {openMenu.material.status !== "APPROVED" && (
            <button
              type="button"
              role="menuitem"
              disabled={isPending}
              onClick={() =>
                handleStatusChange(openMenu.material.id, "APPROVED")
              }
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              Yayına Al (Onayla)
            </button>
          )}

          {openMenu.material.status !== "REJECTED" && (
            <button
              type="button"
              role="menuitem"
              disabled={isPending}
              onClick={() =>
                handleStatusChange(openMenu.material.id, "REJECTED")
              }
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-amber-700 hover:bg-amber-50 transition-colors"
            >
              <XCircle size={16} aria-hidden="true" />
              Yayından Kaldır (Reddet)
            </button>
          )}

          <div className="my-1 border-t border-slate-100" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = openMenu.material;
              setOpenMenu(null);
              setDeletingMaterial(target);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <Trash2 size={16} aria-hidden="true" />
            Kalıcı Olarak Sil
          </button>
        </div>
      )}

      {/* Düzenleme Modalı */}
      {editingMaterial && editForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-material-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        >
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
              <div>
                <h2
                  id="edit-material-title"
                  className="text-xl font-black text-slate-900"
                >
                  Materyali Düzenle
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">
                  ID: {editingMaterial.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingMaterial(null);
                  setEditForm(null);
                }}
                aria-label="Düzenleme penceresini kapat"
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                <X size={20} />
              </button>
            </div>

            {editError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label
                  htmlFor="edit-title"
                  className="block text-sm font-bold text-slate-700 mb-1.5"
                >
                  Başlık
                </label>
                <input
                  id="edit-title"
                  type="text"
                  required
                  minLength={5}
                  maxLength={150}
                  value={editForm.title}
                  onChange={(event) =>
                    setEditForm((prev) =>
                      prev ? { ...prev, title: event.target.value } : prev,
                    )
                  }
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-description"
                  className="block text-sm font-bold text-slate-700 mb-1.5"
                >
                  Açıklama (Opsiyonel)
                </label>
                <textarea
                  id="edit-description"
                  rows={3}
                  maxLength={500}
                  value={editForm.description}
                  onChange={(event) =>
                    setEditForm((prev) =>
                      prev
                        ? { ...prev, description: event.target.value }
                        : prev,
                    )
                  }
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-author"
                    className="block text-sm font-bold text-slate-700 mb-1.5"
                  >
                    Yazar Adı
                  </label>
                  <input
                    id="edit-author"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={editForm.authorName}
                    onChange={(event) =>
                      setEditForm((prev) =>
                        prev
                          ? { ...prev, authorName: event.target.value }
                          : prev,
                      )
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-status"
                    className="block text-sm font-bold text-slate-700 mb-1.5"
                  >
                    Yayın Durumu
                  </label>
                  <select
                    id="edit-status"
                    value={editForm.status}
                    onChange={(event) =>
                      setEditForm((prev) =>
                        prev
                          ? {
                              ...prev,
                              status: event.target.value as FileStatus,
                            }
                          : prev,
                      )
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                  >
                    {FILE_STATUS_VALUES.map((statusValue) => (
                      <option key={statusValue} value={statusValue}>
                        {FILE_STATUS_LABELS[statusValue]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="edit-grade"
                    className="block text-sm font-bold text-slate-700 mb-1.5"
                  >
                    Sınıf
                  </label>
                  <select
                    id="edit-grade"
                    value={editForm.grade}
                    onChange={(event) =>
                      setEditForm((prev) =>
                        prev
                          ? {
                              ...prev,
                              grade: event.target.value as GradeLevel,
                            }
                          : prev,
                      )
                    }
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                  >
                    {GRADE_VALUES.map((gradeValue) => (
                      <option key={gradeValue} value={gradeValue}>
                        {GRADE_LABELS[gradeValue]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-subject"
                    className="block text-sm font-bold text-slate-700 mb-1.5"
                  >
                    Ders
                  </label>
                  <select
                    id="edit-subject"
                    value={editForm.subject}
                    onChange={(event) =>
                      setEditForm((prev) =>
                        prev
                          ? {
                              ...prev,
                              subject: event.target.value as SubjectType,
                            }
                          : prev,
                      )
                    }
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                  >
                    {SUBJECT_VALUES.map((subjectValue) => (
                      <option key={subjectValue} value={subjectValue}>
                        {SUBJECT_LABELS[subjectValue]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-category"
                    className="block text-sm font-bold text-slate-700 mb-1.5"
                  >
                    Kategori
                  </label>
                  <select
                    id="edit-category"
                    value={editForm.category}
                    onChange={(event) =>
                      setEditForm((prev) =>
                        prev
                          ? {
                              ...prev,
                              category: event.target.value as ContentCategory,
                            }
                          : prev,
                      )
                    }
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-sky-500 outline-none"
                  >
                    {CATEGORY_VALUES.map((categoryValue) => (
                      <option key={categoryValue} value={categoryValue}>
                        {CATEGORY_LABELS[categoryValue]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    setEditingMaterial(null);
                    setEditForm(null);
                  }}
                  className="px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-slate-900 hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  {isPending && (
                    <Loader2
                      size={16}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  Değişiklikleri Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Kalıcı Silme Onay Modalı */}
      {deletingMaterial && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-material-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        >
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 mb-4">
              <div className="p-2.5 rounded-xl bg-rose-50">
                <AlertTriangle size={22} aria-hidden="true" />
              </div>
              <h2
                id="delete-material-title"
                className="text-xl font-black text-slate-900"
              >
                Materyali Kalıcı Olarak Sil
              </h2>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              <strong className="text-slate-900">
                {deletingMaterial.title}
              </strong>{" "}
              materyali veritabanından ve Cloudflare R2 depolama alanından
              kalıcı olarak silinecektir. Bu işlem geri alınamaz.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setDeletingMaterial(null)}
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
