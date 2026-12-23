"use server";

import crypto from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { Role, type Prisma } from "@prisma/client";
import { fileTypeFromBuffer } from "file-type";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/infrastructure/database/prisma";
import { logger } from "@/infrastructure/logger";
import { uploadToR2 } from "@/infrastructure/storage/r2";
import {
  DEFAULT_ADVERTISING_CONFIG,
  type AdvertisingSettingsConfig,
} from "@/modules/advertising/config/ad-slots";
import { SaveAdvertisingSettingsSchema } from "@/modules/advertising/schemas/advertising.schema";
import {
  ADVERTISING_CACHE_TAG,
  ADVERTISING_SETTING_KEY,
} from "@/modules/advertising/services/advertising.service";

const MAX_BANNER_BYTES = 900 * 1024; // 900 KB (Next.js 1MB Server Action sınırı altında güvenli)
const ALLOWED_BANNER_MIME_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

/**
 * Reklam yönetimi Admin (Owner dahil) ve Moderatör rollerine açıktır.
 */
async function requireAdsManager() {
  const session = await auth();

  if (
    !session?.user ||
    (session.user.role !== Role.ADMIN && session.user.role !== Role.MODERATOR)
  ) {
    throw new Error("Bu işlem için yönetici veya moderatör yetkisi gereklidir.");
  }

  return session.user;
}

function revalidateAdvertisingViews() {
  revalidateTag(ADVERTISING_CACHE_TAG, { expire: 0 });

  revalidatePath("/admin/ads");
  revalidatePath("/");
  revalidatePath("/materyaller");
  revalidatePath("/haberler");
  revalidatePath("/haberler/[slug]", "page");
  revalidatePath("/[gradeSlug]", "page");
  revalidatePath("/[gradeSlug]/[subjectSlug]", "page");
}

export async function saveAdvertisingConfig(
  config: AdvertisingSettingsConfig,
  reason?: string,
) {
  try {
    const actor = await requireAdsManager();
    const validated = SaveAdvertisingSettingsSchema.parse({ config, reason });

    const currentSetting = await prisma.systemSetting.findUnique({
      where: { key: ADVERTISING_SETTING_KEY },
      select: { value: true },
    });

    const newJsonValue =
      validated.config as unknown as Prisma.InputJsonValue;
    const oldJsonValue = (currentSetting?.value ??
      DEFAULT_ADVERTISING_CONFIG) as unknown as Prisma.InputJsonValue;

    await prisma.$transaction(async (tx) => {
      await tx.systemSetting.upsert({
        where: { key: ADVERTISING_SETTING_KEY },
        update: {
          value: newJsonValue,
          updatedBy: actor.id,
        },
        create: {
          key: ADVERTISING_SETTING_KEY,
          value: newJsonValue,
          updatedBy: actor.id,
        },
      });

      await tx.settingHistory.create({
        data: {
          settingKey: ADVERTISING_SETTING_KEY,
          oldValue: oldJsonValue,
          newValue: newJsonValue,
          changedBy: actor.id as string,
          reason: validated.reason,
        },
      });
    });

    logger.info(
      { actorId: actor.id, role: actor.role },
      "Reklam yapılandırması güncellendi.",
    );

    revalidateAdvertisingViews();

    return {
      success: true as const,
    };
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return {
        success: false as const,
        error:
          error.issues[0]?.message ||
          "Lütfen reklam alanlarındaki bilgileri kontrol edin.",
      };
    }

    logger.error({ err: error }, "Reklam ayarları kaydedilirken hata");

    return {
      success: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Reklam ayarları kaydedilemedi.",
    };
  }
}

export async function resetAdvertisingConfig(reason?: string) {
  return saveAdvertisingConfig(
    DEFAULT_ADVERTISING_CONFIG,
    reason?.trim() || "Tüm reklam alanları varsayılan (pasif) duruma sıfırlandı",
  );
}

export async function uploadSponsorBannerAction(formData: FormData) {
  try {
    const actor = await requireAdsManager();

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return {
        success: false as const,
        error: "Yüklenecek görsel dosyası bulunamadı.",
      };
    }

    if (file.size === 0) {
      return {
        success: false as const,
        error: "Seçilen dosya boş görünüyor.",
      };
    }

    if (file.size > MAX_BANNER_BYTES) {
      return {
        success: false as const,
        error: "Banner görseli en fazla 900 KB boyutunda olabilir.",
      };
    }

    const hasR2Config = Boolean(
      process.env.R2_ACCOUNT_ID &&
        process.env.R2_ACCESS_KEY_ID &&
        process.env.R2_SECRET_ACCESS_KEY &&
        process.env.R2_BUCKET_NAME &&
        process.env.R2_PUBLIC_URL,
    );

    if (!hasR2Config) {
      return {
        success: false as const,
        error:
          "Cloudflare R2 depolama ayarları eksik. Görsel yolunu yerel (/ads/...) olarak girebilirsiniz.",
      };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = await fileTypeFromBuffer(buffer);
    const ext = detected ? ALLOWED_BANNER_MIME_EXT[detected.mime] : undefined;

    if (!detected || !ext) {
      return {
        success: false as const,
        error: "Yalnızca gerçek PNG, JPG veya WebP görselleri yüklenebilir.",
      };
    }

    const objectKey = `ads/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const publicUrl = await uploadToR2(buffer, objectKey, detected.mime);

    logger.info(
      { actorId: actor.id, objectKey, mime: detected.mime },
      "Sponsor banner görseli R2'ye yüklendi.",
    );

    return {
      success: true as const,
      imageUrl: publicUrl,
    };
  } catch (error: unknown) {
    logger.error({ err: error }, "Sponsor banner görseli yüklenemedi");

    return {
      success: false as const,
      error: "Görsel yüklenirken bir hata oluştu.",
    };
  }
}
