import { z } from "zod";
import {
    GradeLevel,
    ContentCategory,
    SubjectType,
    FileStatus,
} from "@prisma/client";

export const createMaterialSchema = z.object({
    title: z.string().min(5, "Title is too short").max(150, "Title is too long"),
    description: z.string().max(500).optional().nullable(),
    authorName: z.string().min(2, "Author name is required").max(100),

    grade: z.nativeEnum(GradeLevel, { message: "Invalid grade level" }),
    subject: z.nativeEnum(SubjectType, { message: "Invalid subject" }), // 🚀 YENİ
    category: z.nativeEnum(ContentCategory, { message: "Invalid category" }),

    turnstileToken: z.string().min(1, "Security token is required"),
});

export const getMaterialsQuerySchema = z.object({
    page: z.coerce.number().int().positive().catch(1),
    limit: z.coerce.number().int().positive().max(50).catch(12),
    grade: z.nativeEnum(GradeLevel).optional().catch(undefined),
    subject: z.nativeEnum(SubjectType).optional().catch(undefined),
    category: z.nativeEnum(ContentCategory).optional().catch(undefined),
    search: z.string().optional().catch(undefined),
});

export const adminUpdateMaterialSchema = z.object({
    title: z
        .string()
        .trim()
        .min(5, "Başlık en az 5 karakter olmalıdır.")
        .max(150, "Başlık en fazla 150 karakter olabilir."),
    description: z
        .string()
        .trim()
        .max(500, "Açıklama en fazla 500 karakter olabilir.")
        .optional()
        .nullable()
        .transform((val) => (val && val.length > 0 ? val : null)),
    authorName: z
        .string()
        .trim()
        .min(2, "Yazar adı en az 2 karakter olmalıdır.")
        .max(100, "Yazar adı en fazla 100 karakter olabilir."),
    grade: z.nativeEnum(GradeLevel, { message: "Geçersiz sınıf seçimi." }),
    subject: z.nativeEnum(SubjectType, { message: "Geçersiz ders seçimi." }),
    category: z.nativeEnum(ContentCategory, { message: "Geçersiz kategori seçimi." }),
    status: z.nativeEnum(FileStatus, { message: "Geçersiz durum seçimi." }),
});

export type AdminUpdateMaterialInput = z.input<typeof adminUpdateMaterialSchema>;
export type AdminUpdateMaterialData = z.infer<typeof adminUpdateMaterialSchema>;
