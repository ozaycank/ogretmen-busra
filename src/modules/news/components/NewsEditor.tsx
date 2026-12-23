"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import type { News } from "@prisma/client";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  LayoutTemplate,
  Loader2,
  Save,
  Settings,
  X,
} from "lucide-react";
import "react-quill-new/dist/quill.snow.css";

import {
  previewNewsContent,
  saveNews,
} from "@/app/admin/(protected)/news/actions";
import {
  createNewsExcerpt,
  getNewsPlainText,
} from "@/modules/news/utils/news-content";

const ReactQuill = dynamic(() => import("react-quill-new"), {
  ssr: false,

  loading: () => (
    <div className="min-h-[400px] w-full flex items-center justify-center bg-slate-50 text-slate-400 rounded-xl">
      Editör Yükleniyor...
    </div>
  ),
});

const generateSlug = (text: string) => {
  return text
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

interface NewsEditorProps {
  initialData?: Partial<News> | null;
}

interface EditorFormState {
  title: string;
  slug: string;
  label: string;
  imageUrl: string;
  content: string;

  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";

  seoTitle: string;
  seoDescription: string;
}

export default function NewsEditor({ initialData }: NewsEditorProps) {
  const router = useRouter();

  const [id, setId] = useState<string | null>(initialData?.id || null);

  const [formData, setFormData] = useState<EditorFormState>({
    title: initialData?.title || "",
    slug: initialData?.slug || "",
    label: initialData?.label || "GÜNDEM",
    imageUrl: initialData?.imageUrl || "",
    content: initialData?.content || "",
    status: initialData?.status || "DRAFT",
    seoTitle: initialData?.seoTitle || "",
    seoDescription: initialData?.seoDescription || "",
  });

  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"editor" | "seo">("editor");

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewHtml, setPreviewHtml] = useState("");

  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const updateField = <K extends keyof EditorFormState>(
    field: K,
    value: EditorFormState[K],
  ) => {
    setFormData((previous) => {
      const updated = {
        ...previous,
        [field]: value,
      };

      if (field === "title" && !id && !initialData) {
        updated.slug = generateSlug(String(value));
      }

      return updated;
    });
  };

  const handleSave = useCallback(
    async (isAutoSave = false) => {
      const trimmedTitle = formData.title.trim();
      const normalizedSlug = generateSlug(formData.slug || trimmedTitle);
      const plainTextContent = getNewsPlainText(formData.content);

      if (trimmedTitle.length < 5) {
        if (!isAutoSave) {
          setSaveStatus("error");
          setErrorMessage("Başlık en az 5 karakter olmalıdır.");
        }
        return;
      }

      if (normalizedSlug.length < 3) {
        if (!isAutoSave) {
          setSaveStatus("error");
          setErrorMessage("URL uzantısı (slug) en az 3 karakter olmalıdır.");
        }
        return;
      }

      if (plainTextContent.length < 10) {
        if (!isAutoSave) {
          setSaveStatus("error");
          setErrorMessage("Haber içeriği en az 10 karakter olmalıdır.");
        }
        return;
      }

      setSaveStatus("saving");
      if (!isAutoSave) {
        setErrorMessage("");
      }

      const payload: EditorFormState = {
        ...formData,
        title: trimmedTitle,
        slug: normalizedSlug,
      };

      const response = await saveNews(id, payload);

      if (response.success) {
        if (!id && response.id) {
          setId(response.id);
        }

        if (normalizedSlug !== formData.slug) {
          setFormData((prev) => ({ ...prev, slug: normalizedSlug }));
        }

        setSaveStatus("saved");
        setErrorMessage("");

        if (!isAutoSave) {
          router.push("/admin/news");
          router.refresh();
        }

        if (resetTimerRef.current) {
          clearTimeout(resetTimerRef.current);
        }
        resetTimerRef.current = setTimeout(() => {
          setSaveStatus("idle");
        }, 3000);
      } else {
        setSaveStatus("error");
        setErrorMessage(response.error || "Haber kaydedilemedi.");
      }
    },
    [formData, id, router],
  );

  const handleOpenPreview = async () => {
    setIsPreviewOpen(true);
    setIsPreviewLoading(true);
    const res = await previewNewsContent(formData.content);
    setPreviewHtml(res.success ? res.html : "");
    setIsPreviewLoading(false);
  };

  useEffect(() => {
    if (formData.status !== "DRAFT" || !formData.title || !formData.content) {
      return;
    }

    const timer = setTimeout(() => {
      handleSave(true);
    }, 15000);

    return () => {
      clearTimeout(timer);
    };
  }, [formData, handleSave]);

  /**
   * H1 yerine H2/H3 tutulması bilinçlidir.
   *
   * Haber detay sayfasının ana title'ı zaten H1'dir.
   * Ancak eski/paste edilmiş H1 içerikler detay sayfasında
   * yine doğru biçimde render edilir.
   */
  const editorModules = useMemo(
    () => ({
      toolbar: [
        [
          {
            header: [2, 3, false],
          },
        ],

        ["bold", "italic", "underline", "strike", "blockquote"],

        [
          {
            list: "ordered",
          },
          {
            list: "bullet",
          },
          {
            indent: "-1",
          },
          {
            indent: "+1",
          },
        ],

        ["link", "image"],

        ["clean"],
      ],
    }),
    [],
  );

  const seoPreview = createNewsExcerpt(formData.content, 150);
  const canUseNextImagePreview = formData.imageUrl
    .trim()
    .startsWith("https://r2.ogretmenbusra.com/");

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          {errorMessage && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-3 text-sm font-bold"
            >
              <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("editor")}
                  className={`font-bold flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${
                    activeTab === "editor"
                      ? "bg-sky-50 text-sky-700"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  <LayoutTemplate size={18} aria-hidden="true" />
                  İçerik
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("seo")}
                  className={`font-bold flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${
                    activeTab === "seo"
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  <Settings size={18} aria-hidden="true" />
                  SEO Ayarları
                </button>
              </div>
            </div>

            {activeTab === "editor" ? (
              <div className="space-y-5">
                <input
                  type="text"
                  value={formData.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  placeholder="Haber Başlığı"
                  className="w-full text-2xl font-black text-slate-900 border-none focus:ring-0 placeholder:text-slate-300 p-0 outline-none"
                />

                <input
                  type="text"
                  value={formData.slug}
                  onChange={(event) =>
                    updateField(
                      "slug",
                      event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                    )
                  }
                  onBlur={() =>
                    updateField("slug", generateSlug(formData.slug))
                  }
                  placeholder="url-uzantisi-slug"
                  className="w-full text-sm font-mono text-sky-600 bg-sky-50 p-2 rounded-lg border border-sky-100 focus:outline-none"
                />

                <div className="bg-white min-h-[400px]">
                  <ReactQuill
                    theme="snow"
                    value={formData.content}
                    onChange={(value) => updateField("content", value)}
                    modules={editorModules}
                    className="h-[350px] pb-12"
                    placeholder="Haberin içeriğini yazmaya başlayın..."
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Meta Başlık (Maks 60 Karakter)
                  </label>

                  <input
                    type="text"
                    value={formData.seoTitle}
                    onChange={(event) =>
                      updateField("seoTitle", event.target.value)
                    }
                    className="w-full border border-slate-200 rounded-xl p-3"
                    maxLength={60}
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Meta Açıklama (Maks 160 Karakter)
                  </label>

                  <textarea
                    value={formData.seoDescription}
                    onChange={(event) =>
                      updateField("seoDescription", event.target.value)
                    }
                    className="w-full border border-slate-200 rounded-xl p-3 resize-none"
                    rows={3}
                    maxLength={160}
                  />
                </div>

                <div className="mt-8 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <p className="text-xs font-bold text-slate-500 mb-3 uppercase tracking-wider">
                    Google Arama Önizlemesi
                  </p>

                  <div className="text-[20px] text-[#1a0dab] hover:underline cursor-pointer truncate">
                    {formData.seoTitle || formData.title || "Başlık"}
                  </div>

                  <div className="text-[14px] text-[#006621] truncate">
                    ogretmenbusra.com/haberler/
                    {formData.slug || "url"}
                  </div>

                  <div className="text-[14px] text-[#545454] mt-1 line-clamp-2">
                    {formData.seoDescription ||
                      seoPreview ||
                      "Açıklama girilmedi."}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SAĞ PANEL */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-bold text-slate-900">Yayın Durumu</h3>

              {saveStatus === "saving" && (
                <span className="flex items-center gap-1 text-xs font-bold text-sky-600">
                  <Loader2 size={14} className="animate-spin" />
                  Kaydediliyor
                </span>
              )}

              {saveStatus === "saved" && (
                <span className="flex items-center gap-1 text-xs font-bold text-emerald-600">
                  <CheckCircle2 size={14} />
                  Kaydedildi
                </span>
              )}

              {saveStatus === "error" && (
                <span className="text-xs font-bold text-rose-600">
                  Kaydetme başarısız
                </span>
              )}
            </div>

            <select
              value={formData.status}
              onChange={(event) =>
                updateField(
                  "status",
                  event.target.value as EditorFormState["status"],
                )
              }
              className="w-full p-3 border border-slate-200 rounded-xl bg-slate-50 font-bold text-slate-700"
            >
              <option value="DRAFT">Taslak Olarak Tut</option>
              <option value="PUBLISHED">Hemen Yayınla</option>
              <option value="ARCHIVED">Arşivle</option>
            </select>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Kategori Etiketi
              </label>

              <select
                value={formData.label}
                onChange={(event) => updateField("label", event.target.value)}
                className="w-full p-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-700"
              >
                <option value="MEB">MEB</option>
                <option value="ATAMA">ATAMA</option>
                <option value="GÜNDEM">GÜNDEM</option>
                <option value="MAAŞ">MAAŞ</option>
                <option value="DUYURU">DUYURU</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Kapak Görseli URL
              </label>

              <input
                type="text"
                value={formData.imageUrl}
                onChange={(event) =>
                  updateField("imageUrl", event.target.value)
                }
                placeholder="https://..."
                className="w-full border border-slate-200 rounded-xl p-3 text-sm"
              />
            </div>

            <div className="pt-4 flex gap-3">
              <button
                type="button"
                onClick={handleOpenPreview}
                className="flex-1 px-4 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
              >
                <Eye size={18} aria-hidden="true" />
                Önizle
              </button>

              <button
                type="button"
                disabled={saveStatus === "saving"}
                onClick={() => handleSave(false)}
                className="flex-1 px-4 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
              >
                {saveStatus === "saving" ? (
                  <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Save size={18} aria-hidden="true" />
                )}
                {formData.status === "PUBLISHED" ? "Yayınla" : "Kaydet"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Güvenli Haber Önizleme Modalı */}
      {isPreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="news-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        >
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl max-h-[85vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold mb-2">
                  {formData.label}
                </span>
                <h2
                  id="news-preview-title"
                  className="text-2xl font-black text-slate-900"
                >
                  {formData.title || "Başlık girilmedi"}
                </h2>
                <p className="text-xs font-mono text-slate-400 mt-1">
                  /haberler/{formData.slug || "url"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                aria-label="Önizlemeyi kapat"
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                <X size={20} />
              </button>
            </div>

            {canUseNextImagePreview && (
              <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
                <Image
                  src={formData.imageUrl.trim()}
                  alt={formData.title || "Kapak görseli"}
                  fill
                  sizes="(max-width: 768px) 100vw, 720px"
                  className="object-cover"
                />
              </div>
            )}

            {!canUseNextImagePreview && formData.imageUrl.trim() && (
              <a
                href={formData.imageUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-bold text-sky-600 hover:underline"
              >
                Kapak görseli bağlantısını yeni sekmede aç
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}

            {isPreviewLoading ? (
              <div className="py-12 flex items-center justify-center text-slate-400">
                <Loader2 size={24} className="animate-spin" />
              </div>
            ) : previewHtml ? (
              <div
                className="prose prose-slate max-w-none"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            ) : (
              <p className="text-sm text-slate-500">
                Henüz önizlenecek haber içeriği girilmedi.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
