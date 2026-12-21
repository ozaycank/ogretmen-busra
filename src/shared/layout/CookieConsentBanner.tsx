"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cookie } from "lucide-react";

import { useCookieConsent } from "@/shared/providers/CookieProvider";

export default function CookieConsentBanner() {
  const pathname = usePathname();
  const { isLoaded, hasDecided, acceptAll, rejectAllOptional } =
    useCookieConsent();

  // Admin panelinde, çerez yönetimi sayfasında veya kullanıcı kararını verdiyse gösterme.
  if (
    !isLoaded ||
    hasDecided ||
    pathname?.startsWith("/admin") ||
    pathname === "/cerezler"
  ) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Çerez tercihleri bildirimi"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4 print:hidden"
    >
      <div className="pointer-events-auto mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl shadow-slate-900/10 backdrop-blur-md sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Cookie className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="space-y-1 text-sm leading-relaxed text-slate-600">
              <p className="font-bold text-slate-900">Çerez Tercihleriniz</p>
              <p>
                Temel site güvenliği için zorunlu çerezler kullanılır. Analiz
                ve reklam çerezleri yalnızca açık rızanızla etkinleştirilir;
                eğitim içeriği gereği reklamlar varsayılan olarak
                kişiselleştirilmeden sunulur. Ayrıntılar için{" "}
                <Link
                  href="/gizlilik"
                  className="font-semibold text-sky-600 hover:underline"
                >
                  Gizlilik Politikası
                </Link>{" "}
                ve{" "}
                <Link
                  href="/kvkk-aydinlatma-metni"
                  className="font-semibold text-sky-600 hover:underline"
                >
                  KVKK Aydınlatma Metni
                </Link>
                &apos;ni inceleyebilirsiniz.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap lg:shrink-0">
            <button
              type="button"
              onClick={rejectAllOptional}
              className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
            >
              Sadece Zorunlular
            </button>

            <Link
              href="/cerezler"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-center text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
            >
              Tercihleri Yönet
            </Link>

            <button
              type="button"
              onClick={acceptAll}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
            >
              Tümünü Kabul Et
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
