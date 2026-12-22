"use server";

import {
    revalidatePath,
    revalidateTag,
} from "next/cache";
import { headers } from "next/headers";

import {
    AuditAction,
    FileStatus,
    Role,
    type Prisma,
} from "@prisma/client";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/infrastructure/database/prisma";
import { logger } from "@/infrastructure/logger";
import { deleteFromR2 } from "@/infrastructure/storage/r2";
import {
    adminUpdateMaterialSchema,
    type AdminUpdateMaterialInput,
} from "@/modules/materials/schemas/material.schema";
import {
    ADMIN_EXPORT_MAX_ROWS,
    buildMaterialsCsv,
    CATEGORY_VALUES,
    FILE_STATUS_VALUES,
    GRADE_VALUES,
    parseAllowedValue,
    SUBJECT_VALUES,
} from "@/modules/materials/utils/admin-materials.utils";

const MATERIALS_CACHE_TAG = "materials";

async function requireModeratorOrAdmin() {
    const session = await auth();

    if (
        !session?.user ||
        (session.user.role !== Role.ADMIN &&
            session.user.role !== Role.MODERATOR)
    ) {
        throw new Error("Yetkisiz işlem.");
    }

    return session.user;
}

async function getRequestIp(): Promise<string> {
    const headerList = await headers();

    return (
        headerList.get("cf-connecting-ip") ||
        headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "127.0.0.1"
    );
}

function revalidatePublicMaterialContent(slug?: string) {
    /*
     * unstable_cache ile cache'lenen bütün materyal
     * sorgularını anında geçersiz yap.
     *
     * Next.js 16'da tek parametreli revalidateTag
     * deprecated olduğu için explicit expire kullanıyoruz.
     */
    revalidateTag(MATERIALS_CACHE_TAG, {
        expire: 0,
    });

    /*
     * Public route çıktıları.
     */
    revalidatePath("/");
    revalidatePath("/materyaller");
    revalidatePath("/genel-materyaller");

    /*
     * Sınıf ve ders landing sayfaları.
     */
    revalidatePath("/[gradeSlug]", "page");
    revalidatePath("/[gradeSlug]/[subjectSlug]", "page");

    /*
     * Tek materyal işleminde yalnız ilgili detay sayfasını
     * invalidate etmek daha verimli.
     */
    if (slug) {
        revalidatePath(`/materyal/${slug}`);
    } else {
        /*
         * Bulk işlemde hangi slugların etkilendiğini tek tek
         * dolaşmak yerine route pattern invalidate edilir.
         */
        revalidatePath("/materyal/[slug]", "page");
    }
}

function revalidateAdminMaterialViews() {
    revalidatePath("/admin/materials");
    revalidatePath("/admin/materials/pending");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/moderation");
}

function getAuditAction(newStatus: FileStatus): AuditAction {
    if (newStatus === FileStatus.APPROVED) {
        return AuditAction.MATERIAL_APPROVED;
    }

    if (newStatus === FileStatus.REJECTED) {
        return AuditAction.MATERIAL_REJECTED;
    }

    /*
     * Mevcut uygulama davranışını bozmayalım.
     * Diğer statüler mevcut audit enum'ında ayrı bir
     * STATUS_CHANGED tipi bulunmadığından eski fallback korunuyor.
     */
    return AuditAction.MATERIAL_DELETED;
}

export async function updateMaterialStatus(
    materialId: string,
    newStatus: FileStatus,
) {
    try {
        const user = await requireModeratorOrAdmin();
        const ip = await getRequestIp();

        const updated = await prisma.material.update({
            where: {
                id: materialId,
            },
            data: {
                status: newStatus,
            },
        });

        await prisma.auditLog.create({
            data: {
                userId: user.id,
                action: getAuditAction(newStatus),
                ipAddress: ip,
                details:
                    `Materyal ${newStatus} durumuna çekildi: ` +
                    `${updated.title} (${updated.id})`,
            },
        });

        revalidateAdminMaterialViews();
        revalidatePublicMaterialContent(updated.slug);

        return {
            success: true,
        };
    } catch (error) {
        logger.error(
            {
                err: error,
                materialId,
            },
            "Materyal durumu güncellenirken hata",
        );

        return {
            success: false,
            error: "İşlem başarısız oldu.",
        };
    }
}

export async function bulkUpdateStatus(
    materialIds: string[],
    newStatus: FileStatus,
) {
    try {
        const user = await requireModeratorOrAdmin();
        const uniqueIds = Array.from(
            new Set(materialIds.map((id) => id.trim()).filter(Boolean)),
        );

        if (uniqueIds.length === 0) {
            return {
                success: true,
            };
        }

        const ip = await getRequestIp();
        const auditAction = getAuditAction(newStatus);

        await prisma.$transaction(async (tx) => {
            await tx.material.updateMany({
                where: {
                    id: {
                        in: uniqueIds,
                    },
                },
                data: {
                    status: newStatus,
                },
            });

            await tx.auditLog.createMany({
                data: uniqueIds.map((id) => ({
                    userId: user.id,
                    action: auditAction,
                    ipAddress: ip,
                    details: `Toplu durum güncellemesi: Materyal ${id} -> ${newStatus}`,
                })),
            });
        });

        revalidateAdminMaterialViews();
        revalidatePublicMaterialContent();

        return {
            success: true,
        };
    } catch (error) {
        logger.error(
            {
                err: error,
                materialIds,
            },
            "Toplu materyal durumu güncellenirken hata",
        );

        return {
            success: false,
            error: "Toplu işlem başarısız.",
        };
    }
}

export async function updateMaterial(
    materialId: string,
    input: AdminUpdateMaterialInput,
) {
    try {
        const user = await requireModeratorOrAdmin();
        const trimmedId = materialId.trim();

        if (!trimmedId) {
            return {
                success: false,
                error: "Geçersiz materyal kimliği.",
            };
        }

        const validated = adminUpdateMaterialSchema.parse(input);
        const ip = await getRequestIp();

        const existing = await prisma.material.findUnique({
            where: { id: trimmedId },
            select: {
                id: true,
                title: true,
                slug: true,
                status: true,
            },
        });

        if (!existing) {
            return {
                success: false,
                error: "Güncellenecek materyal bulunamadı.",
            };
        }

        const updated = await prisma.material.update({
            where: { id: trimmedId },
            data: {
                title: validated.title,
                description: validated.description,
                authorName: validated.authorName,
                grade: validated.grade,
                subject: validated.subject,
                category: validated.category,
                status: validated.status,
            },
        });

        /*
         * Yalnızca durum gerçekten değiştiyse ilgili AuditAction kaydını yaz;
         * böylece salt metin düzenlemeleri "Bugün Onaylanan" sayacını bozmaz.
         */
        if (existing.status !== updated.status) {
            await prisma.auditLog.create({
                data: {
                    userId: user.id,
                    action: getAuditAction(updated.status),
                    ipAddress: ip,
                    details:
                        `Materyal düzenlendi ve ${updated.status} durumuna alındı: ` +
                        `${updated.title} (${updated.id})`,
                },
            });
        }

        logger.info(
            {
                adminId: user.id,
                materialId: updated.id,
                previousStatus: existing.status,
                nextStatus: updated.status,
            },
            "Materyal meta verileri güncellendi",
        );

        revalidateAdminMaterialViews();
        revalidatePublicMaterialContent(updated.slug);

        return {
            success: true,
        };
    } catch (error) {
        if (error instanceof z.ZodError) {
            return {
                success: false,
                error: error.issues[0]?.message || "Lütfen form alanlarını kontrol edin.",
            };
        }

        logger.error(
            {
                err: error,
                materialId,
            },
            "Materyal güncellenirken hata",
        );

        return {
            success: false,
            error: "Materyal güncellenemedi.",
        };
    }
}

export async function deleteMaterial(materialId: string) {
    try {
        const user = await requireModeratorOrAdmin();
        const trimmedId = materialId.trim();

        if (!trimmedId) {
            return {
                success: false,
                error: "Geçersiz materyal kimliği.",
            };
        }

        const ip = await getRequestIp();

        const existing = await prisma.material.findUnique({
            where: { id: trimmedId },
            select: {
                id: true,
                title: true,
                slug: true,
                fileKey: true,
            },
        });

        if (!existing) {
            return {
                success: false,
                error: "Silinecek materyal bulunamadı.",
            };
        }

        await prisma.$transaction(async (tx) => {
            await tx.material.delete({
                where: { id: existing.id },
            });

            await tx.auditLog.create({
                data: {
                    userId: user.id,
                    action: AuditAction.MATERIAL_DELETED,
                    ipAddress: ip,
                    details:
                        `Materyal kalıcı olarak silindi: ${existing.title} (${existing.id}) | ` +
                        `R2 Key: ${existing.fileKey}`,
                },
            });
        });

        try {
            await deleteFromR2(existing.fileKey);
        } catch (r2Error) {
            logger.warn(
                {
                    err: r2Error,
                    materialId: existing.id,
                    fileKey: existing.fileKey,
                },
                "Materyal veritabanından silindi ancak R2 dosyası temizlenemedi",
            );
        }

        logger.info(
            {
                adminId: user.id,
                materialId: existing.id,
            },
            "Materyal silme işlemi tamamlandı",
        );

        revalidateAdminMaterialViews();
        revalidatePublicMaterialContent(existing.slug);

        return {
            success: true,
        };
    } catch (error) {
        logger.error(
            {
                err: error,
                materialId,
            },
            "Materyal silinirken hata",
        );

        return {
            success: false,
            error: "Materyal silinemedi.",
        };
    }
}

export async function exportMaterialsCsv(filters: {
    q?: string;
    status?: string;
    grade?: string;
    category?: string;
    subject?: string;
}) {
    try {
        await requireModeratorOrAdmin();

        const q = filters.q?.trim() || "";
        const statusFilter = parseAllowedValue(filters.status, FILE_STATUS_VALUES);
        const gradeFilter = parseAllowedValue(filters.grade, GRADE_VALUES);
        const categoryFilter = parseAllowedValue(
            filters.category,
            CATEGORY_VALUES,
        );
        const subjectFilter = parseAllowedValue(filters.subject, SUBJECT_VALUES);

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

        const rows = await prisma.material.findMany({
            where: whereClause,
            orderBy: { createdAt: "desc" },
            take: ADMIN_EXPORT_MAX_ROWS,
            select: {
                id: true,
                title: true,
                authorName: true,
                grade: true,
                subject: true,
                category: true,
                status: true,
                fileType: true,
                fileSize: true,
                downloadCount: true,
                viewCount: true,
                createdAt: true,
            },
        });

        const csv = buildMaterialsCsv(rows);
        const dateStamp = new Date().toISOString().slice(0, 10);

        return {
            success: true as const,
            csv,
            filename: `ogretmenbusra-materyaller-${dateStamp}.csv`,
            count: rows.length,
        };
    } catch (error) {
        logger.error({ err: error }, "Materyal CSV dışa aktarımı başarısız");

        return {
            success: false as const,
            error: "Dışa aktarma işlemi başarısız oldu.",
        };
    }
}
