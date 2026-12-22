import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";

import { prisma } from "@/infrastructure/database/prisma";
import MaterialTable from "@/modules/materials/components/MaterialTable";
import {
  ADMIN_MATERIALS_PAGE_SIZE,
  CATEGORY_VALUES,
  FILE_STATUS_VALUES,
  GRADE_VALUES,
  parseAdminMaterialsPage,
  parseAllowedValue,
  SUBJECT_VALUES,
} from "@/modules/materials/utils/admin-materials.utils";

export const metadata: Metadata = {
  title: "Materyal Yönetimi | Admin",
};

export default async function AdminMaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() || "";
  const statusFilter = parseAllowedValue(params.status, FILE_STATUS_VALUES);
  const gradeFilter = parseAllowedValue(params.grade, GRADE_VALUES);
  const categoryFilter = parseAllowedValue(params.category, CATEGORY_VALUES);
  const subjectFilter = parseAllowedValue(params.subject, SUBJECT_VALUES);
  const requestedPage = parseAdminMaterialsPage(params.page);

  const whereClause: Prisma.MaterialWhereInput = {
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(gradeFilter ? { grade: gradeFilter } : {}),
    ...(categoryFilter ? { category: categoryFilter } : {}),
    ...(subjectFilter ? { subject: subjectFilter } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { authorName: { contains: q, mode: "insensitive" } },
            { originalName: { contains: q, mode: "insensitive" } },
            { id: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const totalCount = await prisma.material.count({ where: whereClause });
  const totalPages = Math.max(
    1,
    Math.ceil(totalCount / ADMIN_MATERIALS_PAGE_SIZE),
  );
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * ADMIN_MATERIALS_PAGE_SIZE;

  const materials = await prisma.material.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    skip,
    take: ADMIN_MATERIALS_PAGE_SIZE,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Materyal Kütüphanesi
          </h1>
          <p className="text-slate-500 mt-1">
            Sistemdeki toplam{" "}
            <span className="font-bold text-slate-700">{totalCount}</span>{" "}
            materyali buradan yönetebilirsiniz.
          </p>
        </div>
      </div>

      <MaterialTable
        materials={materials}
        totalCount={totalCount}
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={ADMIN_MATERIALS_PAGE_SIZE}
        initialFilters={{
          q,
          status: statusFilter,
          grade: gradeFilter,
          category: categoryFilter,
          subject: subjectFilter,
        }}
      />
    </div>
  );
}
