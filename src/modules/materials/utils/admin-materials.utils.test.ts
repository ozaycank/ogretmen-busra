import { describe, expect, it } from "vitest";

import {
  buildMaterialsCsv,
  escapeCsvCell,
  FILE_STATUS_VALUES,
  getVisiblePageNumbers,
  parseAdminMaterialsPage,
  parseAllowedValue,
} from "./admin-materials.utils";

describe("admin-materials utilities", () => {
  it("parses page numbers safely with fallback to 1", () => {
    expect(parseAdminMaterialsPage(undefined)).toBe(1);
    expect(parseAdminMaterialsPage("")).toBe(1);
    expect(parseAdminMaterialsPage("0")).toBe(1);
    expect(parseAdminMaterialsPage("-5")).toBe(1);
    expect(parseAdminMaterialsPage("abc")).toBe(1);
    expect(parseAdminMaterialsPage("3")).toBe(3);
    expect(parseAdminMaterialsPage("12")).toBe(12);
  });

  it("validates enum query parameters against allowed values only", () => {
    expect(parseAllowedValue("APPROVED", FILE_STATUS_VALUES)).toBe("APPROVED");
    expect(parseAllowedValue("  REJECTED ", FILE_STATUS_VALUES)).toBe(
      "REJECTED",
    );
    expect(parseAllowedValue("INVALID", FILE_STATUS_VALUES)).toBeUndefined();
    expect(parseAllowedValue(undefined, FILE_STATUS_VALUES)).toBeUndefined();
  });

  it("escapes CSV cells safely and neutralizes formula injection", () => {
    expect(escapeCsvCell('Türkçe "Örnek", Etkinlik')).toBe(
      '"Türkçe ""Örnek"", Etkinlik"',
    );
    expect(escapeCsvCell("=SUM(A1:A5)")).toBe(`"'=SUM(A1:A5)"`);
    expect(escapeCsvCell("+cmd|'/C calc'!A0")).toBe(`"'+cmd|'/C calc'!A0"`);
    expect(escapeCsvCell(null)).toBe('""');
  });

  it("builds UTF-8 BOM CSV output for materials", () => {
    const csv = buildMaterialsCsv([
      {
        id: "mat-1",
        title: "2. Sınıf Türkçe Çalışma Kağıdı",
        authorName: "Büşra Öğretmen",
        grade: "SINIF_2",
        subject: "TURKCE",
        category: "ETKINLIK",
        status: "APPROVED",
        fileType: "pdf",
        fileSize: 1048576,
        downloadCount: 42,
        viewCount: 150,
        createdAt: new Date("2026-12-20T10:00:00.000Z"),
      },
    ]);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"2. Sınıf Türkçe Çalışma Kağıdı"');
    expect(csv).toContain('"2. Sınıf"');
    expect(csv).toContain('"Türkçe"');
    expect(csv).toContain('"1.00"');
  });

  it("computes compact pagination sequences with ellipsis", () => {
    expect(getVisiblePageNumbers(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getVisiblePageNumbers(1, 16)).toEqual([1, 2, "ellipsis", 16]);
    expect(getVisiblePageNumbers(8, 16)).toEqual([
      1,
      "ellipsis",
      7,
      8,
      9,
      "ellipsis",
      16,
    ]);
    expect(getVisiblePageNumbers(16, 16)).toEqual([1, "ellipsis", 15, 16]);
  });
});
