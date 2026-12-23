import type { Metadata } from "next";
import Link from "next/link";
import type { PostStatus, Prisma } from "@prisma/client";
import { AlertCircle, Plus } from "lucide-react";

import { prisma } from "@/infrastructure/database/prisma";
import AdminNewsTable from "@/modules/news/components/AdminNewsTable";
import NewsEditor from "@/modules/news/components/NewsEditor";

export const metadata: Metadata = {
  title: "Haber Yönetimi | Admin",
};

const NEWS_PAGE_SIZE = 20;
const VALID_STATUSES: readonly PostStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

function parseStatus(raw?: string): PostStatus | undefined {
  if (!raw) {
    return undefined;
  }
  const normalized = raw.trim().toUpperCase();
  return VALID_STATUSES.includes(normalized as PostStatus)
    ? (normalized as PostStatus)
    : undefined;
}

function parsePage(raw?: string): number {
  if (!raw) {
    return 1;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

export default async function AdminNewsPage({
  searchParams,
}: {
  searchParams: Promise<{
    action?: string;
    id?: string;
    q?: string;
    status?: string;
    page?: string;
  }>;
}) {
  const { action, id, q, status, page } = await searchParams;

  // URL'de ?action=new varsa Yeni Haber Editörü
  if (action === "new") {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Yeni Haber Ekle
          </h1>
          <Link
            href="/admin/news"
            className="px-5 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Vazgeç
          </Link>
        </div>
        <NewsEditor />
      </div>
    );
  }

  // URL'de ?action=edit&id=... varsa Mevcut Haberi Düzenleme Editörü
  if (action === "edit" && id) {
    const existingNews = await prisma.news.findUnique({
      where: { id: id.trim() },
    });

    if (!existingNews) {
      return (
        <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-xl mx-auto text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          <h1 className="text-xl font-black text-slate-900">
            Haber bulunamadı
          </h1>
          <p className="text-sm text-slate-500">
            Düzenlemek istediğiniz haber silinmiş veya geçersiz bir bağlantıya
            sahip olabilir.
          </p>
          <Link
            href="/admin/news"
            className="inline-flex items-center justify-center px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors"
          >
            Haber Listesine Dön
          </Link>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">
              Haberi Düzenle
            </h1>
            <p className="text-sm text-slate-500 mt-1">{existingNews.title}</p>
          </div>
          <Link
            href="/admin/news"
            className="px-5 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-colors text-center"
          >
            Listeye Dön
          </Link>
        </div>
        <NewsEditor initialData={existingNews} />
      </div>
    );
  }

  // Liste Ekranı
  const queryText = q?.trim() || "";
  const statusFilter = parseStatus(status);
  const requestedPage = parsePage(page);

  const whereClause: Prisma.NewsWhereInput = {
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(queryText
      ? {
          OR: [
            { title: { contains: queryText, mode: "insensitive" } },
            { label: { contains: queryText, mode: "insensitive" } },
            { slug: { contains: queryText, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const totalCount = await prisma.news.count({ where: whereClause });
  const totalPages = Math.max(1, Math.ceil(totalCount / NEWS_PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * NEWS_PAGE_SIZE;

  const newsList = await prisma.news.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    skip,
    take: NEWS_PAGE_SIZE,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Haber ve Duyurular
          </h1>
          <p className="text-slate-500 mt-1">
            Platformdaki toplam{" "}
            <span className="font-bold text-slate-700">{totalCount}</span>{" "}
            eğitim haberini buradan yönetin.
          </p>
        </div>
        <Link
          href="/admin/news?action=new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-sky-600 text-white rounded-xl font-bold hover:bg-sky-700 transition-colors shadow-sm"
        >
          <Plus size={20} aria-hidden="true" /> Yeni Ekle
        </Link>
      </div>

      <AdminNewsTable
        newsList={newsList}
        totalCount={totalCount}
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={NEWS_PAGE_SIZE}
        initialQuery={queryText}
        initialStatus={statusFilter}
      />
    </div>
  );
}
