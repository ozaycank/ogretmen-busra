import type {
    ContentCategory,
    FileStatus,
    GradeLevel,
    SubjectType,
} from "@prisma/client";

export const ADMIN_MATERIALS_PAGE_SIZE = 20;
export const ADMIN_EXPORT_MAX_ROWS = 2000;

export const FILE_STATUS_LABELS: Record<FileStatus, string> = {
    UPLOAD_PENDING: "Onay Bekliyor",
    PROCESSING: "İşleniyor",
    APPROVED: "Yayında (Onaylı)",
    REJECTED: "Reddedildi",
    ORPHANED: "Süresi Doldu",
};

export const GRADE_LABELS: Record<GradeLevel, string> = {
    OKUL_ONCESI: "Okul Öncesi",
    SINIF_1: "1. Sınıf",
    SINIF_2: "2. Sınıf",
    SINIF_3: "3. Sınıf",
    SINIF_4: "4. Sınıf",
    GENEL: "Genel",
};

export const CATEGORY_LABELS: Record<ContentCategory, string> = {
    ETKINLIK: "Etkinlik",
    ODEV: "Ödev",
    KONU_ANLATIMI: "Konu Anlatımı",
    KODLAMA: "Kodlama",
    BELIRLI_GUN_VE_HAFTALAR: "Belirli Gün ve Haftalar",
    UZMAN_NOTLARI: "Uzman Notları",
    SINIF_MATERYALLERI: "Sınıf Materyalleri",
    PIKTES_TURKCE: "PİKTES Türkçe",
    DEGERLER_EGITIMI: "Değerler Eğitimi",
    INTERAKTIF_OYUN: "İnteraktif Oyun",
};

export const SUBJECT_LABELS: Record<SubjectType, string> = {
    TUM_DERSLER: "Tüm Dersler",
    TURKCE: "Türkçe",
    MATEMATIK: "Matematik",
    HAYAT_BILGISI: "Hayat Bilgisi",
    FEN_BILIMLERI: "Fen Bilimleri",
    SOSYAL_BILGILER: "Sosyal Bilgiler",
    INGILIZCE: "İngilizce",
    DIN_KULTURU: "Din Kültürü",
    GORSEL_SANATLAR: "Görsel Sanatlar",
    MUZIK: "Müzik",
    BEDEN_EGITIMI: "Beden Eğitimi",
    BILISIM: "Bilişim",
    SERBEST_ETKINLIK: "Serbest Etkinlik",
    REHBERLIK: "Rehberlik",
    DIL_VE_KONUSMA: "Dil ve Konuşma",
    MOTOR_GELISIM: "Motor Gelişim",
};

export const FILE_STATUS_VALUES = Object.keys(FILE_STATUS_LABELS) as FileStatus[];
export const GRADE_VALUES = Object.keys(GRADE_LABELS) as GradeLevel[];
export const CATEGORY_VALUES = Object.keys(CATEGORY_LABELS) as ContentCategory[];
export const SUBJECT_VALUES = Object.keys(SUBJECT_LABELS) as SubjectType[];

export interface AdminMaterialFilters {
    q?: string;
    status?: FileStatus;
    grade?: GradeLevel;
    category?: ContentCategory;
    subject?: SubjectType;
}

export interface ExportableMaterialRow {
    id: string;
    title: string;
    authorName: string;
    grade: GradeLevel;
    subject: SubjectType;
    category: ContentCategory;
    status: FileStatus;
    fileType: string;
    fileSize: number;
    downloadCount: number;
    viewCount: number;
    createdAt: Date | string;
}

export function parseAdminMaterialsPage(raw?: string): number {
    if (!raw) {
        return 1;
    }

    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
        return 1;
    }

    return parsed;
}

export function parseAllowedValue<T extends string>(
    raw: string | undefined,
    allowed: readonly T[],
): T | undefined {
    if (!raw) {
        return undefined;
    }

    const normalized = raw.trim();
    return allowed.includes(normalized as T) ? (normalized as T) : undefined;
}

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/;

export function escapeCsvCell(value: string | number | null | undefined): string {
    const raw = value === null || value === undefined ? "" : String(value);
    const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const safe = FORMULA_INJECTION_PREFIX.test(normalized)
        ? `'${normalized}`
        : normalized;
    const escaped = safe.replace(/"/g, '""');
    return `"${escaped}"`;
}

export function buildMaterialsCsv(rows: ExportableMaterialRow[]): string {
    const headers = [
        "ID",
        "Başlık",
        "Yazar",
        "Sınıf",
        "Ders",
        "Kategori",
        "Durum",
        "Dosya Türü",
        "Boyut (MB)",
        "İndirme",
        "Görüntülenme",
        "Oluşturulma Tarihi",
    ];

    const lines = [headers.map((header) => escapeCsvCell(header)).join(",")];

    for (const row of rows) {
        const sizeMb = (row.fileSize / 1024 / 1024).toFixed(2);
        const createdIso =
            row.createdAt instanceof Date
                ? row.createdAt.toISOString()
                : String(row.createdAt);

        const cells = [
            row.id,
            row.title,
            row.authorName,
            GRADE_LABELS[row.grade] ?? row.grade,
            SUBJECT_LABELS[row.subject] ?? row.subject,
            CATEGORY_LABELS[row.category] ?? row.category,
            FILE_STATUS_LABELS[row.status] ?? row.status,
            row.fileType.toUpperCase(),
            sizeMb,
            row.downloadCount,
            row.viewCount,
            createdIso,
        ];

        lines.push(cells.map((cell) => escapeCsvCell(cell)).join(","));
    }

    return `\uFEFF${lines.join("\r\n")}`;
}

export function getVisiblePageNumbers(
    currentPage: number,
    totalPages: number,
): Array<number | "ellipsis"> {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const pages: Array<number | "ellipsis"> = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    if (start > 2) {
        pages.push("ellipsis");
    }

    for (let page = start; page <= end; page += 1) {
        pages.push(page);
    }

    if (end < totalPages - 1) {
        pages.push("ellipsis");
    }

    pages.push(totalPages);
    return pages;
}
