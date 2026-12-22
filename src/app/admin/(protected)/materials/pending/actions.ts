"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/infrastructure/database/prisma";
import { FileStatus, AuditAction } from "@prisma/client";
import { headers } from "next/headers";
import { logger } from "@/infrastructure/logger";
import { auth } from "@/auth";

const MATERIALS_CACHE_TAG = "materials";

export async function bulkModerateMaterials(
    materialIds: string[],
    action: "APPROVE" | "REJECT",
    reason?: string,
) {
    try {
        const session = await auth();
        // Sadece Admin ve Moderator yapabilir
        if (
            !session?.user ||
            (session.user.role !== "ADMIN" &&
                session.user.role !== "MODERATOR")
        ) {
            throw new Error("Yetkisiz işlem");
        }

        const headerList = await headers();
        const ip =
            headerList.get("cf-connecting-ip") ||
            headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            "127.0.0.1";

        const newStatus =
            action === "APPROVE" ? FileStatus.APPROVED : FileStatus.REJECTED;
        const auditAction =
            action === "APPROVE"
                ? AuditAction.MATERIAL_APPROVED
                : AuditAction.MATERIAL_REJECTED;

        // Transaction-Safe Bulk Execution
        await prisma.$transaction(async (tx) => {
            // 1. Materyalleri güncelle
            await tx.material.updateMany({
                where: {
                    id: { in: materialIds },
                    status: FileStatus.UPLOAD_PENDING,
                },
                data: {
                    status: newStatus,
                    scanResult: reason ? `Toplu İşlem Notu: ${reason}` : null,
                },
            });

            // 2. Her bir materyal için ayrı ayrı Audit Log oluştur
            const auditLogs = materialIds.map((id) => ({
                userId: session.user.id as string,
                action: auditAction,
                ipAddress: ip,
                details: `Toplu Moderasyon: Materyal ${id} -> ${newStatus}. Sebep: ${reason || "Belirtilmedi"}`,
            }));

            await tx.auditLog.createMany({ data: auditLogs });
        });

        logger.info(
            { adminId: session.user.id, count: materialIds.length, action },
            "Toplu moderasyon işlemi başarılı.",
        );

        revalidateTag(MATERIALS_CACHE_TAG, { expire: 0 });
        revalidatePath("/admin/materials/pending");
        revalidatePath("/admin/materials");
        revalidatePath("/admin/dashboard");
        revalidatePath("/admin/moderation");
        revalidatePath("/");
        revalidatePath("/materyaller");
        revalidatePath("/genel-materyaller");
        revalidatePath("/[gradeSlug]", "page");
        revalidatePath("/[gradeSlug]/[subjectSlug]", "page");
        revalidatePath("/materyal/[slug]", "page");

        return { success: true };
    } catch (error: unknown) {
        logger.error(
            { err: error, materialIds },
            "Toplu moderasyon başarısız oldu.",
        );
        const message =
            error instanceof Error ? error.message : "İşlem başarısız.";
        return { success: false, error: message };
    }
}
