"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";

import { auth } from "@/auth";
import { prisma } from "@/infrastructure/database/prisma";
import { logger } from "@/infrastructure/logger";
import {
    ModerationSettingsSchema,
    type ModerationSettingsData,
    defaultModerationSettings,
} from "@/modules/settings/schemas/settings.schema";

const SETTING_KEY = "MODERATION_RULES";

async function verifySuperAdmin() {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
        throw new Error("Bu işlem için Süper Admin yetkisi gereklidir.");
    }
    return session.user;
}

export async function getModerationSettings(): Promise<ModerationSettingsData> {
    const setting = await prisma.systemSetting.findUnique({ where: { key: SETTING_KEY } });
    if (!setting) return defaultModerationSettings;
    return setting.value as unknown as ModerationSettingsData;
}

export async function updateModerationSettings(data: ModerationSettingsData, reason?: string) {
    try {
        const admin = await verifySuperAdmin();
        const validated = ModerationSettingsSchema.parse(data);

        const currentSetting = await prisma.systemSetting.findUnique({ where: { key: SETTING_KEY } });
        const nextJsonValue = validated as unknown as Prisma.InputJsonValue;
        const previousJsonValue = (currentSetting?.value ?? {}) as Prisma.InputJsonValue;

        // Transaction ile ayarı güncelle ve SettingHistory kaydını oluştur.
        // Not: AuditAction.MATERIAL_APPROVED yerine yalnızca SettingHistory kullanılarak
        // "Bugün Onaylanan Materyal" sayacının yapay artması önlenir.
        await prisma.$transaction(async (tx) => {
            await tx.systemSetting.upsert({
                where: { key: SETTING_KEY },
                update: { value: nextJsonValue, updatedBy: admin.id },
                create: { key: SETTING_KEY, value: nextJsonValue, updatedBy: admin.id },
            });

            await tx.settingHistory.create({
                data: {
                    settingKey: SETTING_KEY,
                    oldValue: previousJsonValue,
                    newValue: nextJsonValue,
                    changedBy: admin.id as string,
                    reason: reason || "Genel ayar güncellemesi",
                },
            });
        });

        logger.info({ adminId: admin.id, reason: reason || null }, "Moderasyon ayarları güncellendi.");
        revalidatePath("/admin/materials/settings");
        return { success: true };
    } catch (error: unknown) {
        logger.error({ err: error }, "Ayarlar güncellenirken hata.");
        const message = error instanceof Error ? error.message : "İşlem başarısız.";
        return { success: false, error: message };
    }
}
