import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/modules/contact/components/ContactForm";
import SocialLinks from "@/shared/ui/SocialLinks";
import {
  Building2,
  Mail,
  MapPin,
  MessageCircleHeart,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  title: "İletişim | Büşra Öğretmen",
  description:
    "Öneri, şikayet, kurumsal sponsorluk, iş birliği veya materyal kaldırma talepleriniz için bizimle iletişime geçin.",
};

interface ContactPageProps {
  searchParams: Promise<{
    konu?: string | string[];
  }>;
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const resolvedSearchParams = await searchParams;
  const rawTopic = resolvedSearchParams?.konu;
  const initialTopic = Array.isArray(rawTopic) ? rawTopic[0] : rawTopic;
  const isSponsorship = initialTopic?.trim().toLowerCase() === "sponsorluk";

  return (
    <div className="max-w-6xl mx-auto pb-12 pt-8">
      <div className="text-center max-w-2xl mx-auto mb-16">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-50 text-rose-600 text-sm font-bold mb-6">
          <MessageCircleHeart size={16} aria-hidden="true" />
          <span>Bize Ulaşın</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-slate-900 leading-tight mb-4">
          {isSponsorship
            ? "Kurumsal İş Birliği ve Sponsorluk"
            : "Fikirlerinizi Önemsiyoruz"}
        </h1>
        <p className="text-lg text-slate-500">
          {isSponsorship
            ? "Eğitim odaklı markanız, yayıneviniz veya kurumunuz için şeffaf sponsorluk ve banner iş birliği talebinizi doğrudan iletebilirsiniz."
            : "Sisteme eklenmesini istediğiniz özellikler, iş birliği teklifleri veya telif hakları ile ilgili konular için mesajınızı bekliyoruz."}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-12 items-start">
        {/* Sol Taraf: İletişim Bilgileri */}
        <aside className="w-full lg:w-[400px] flex-shrink-0 space-y-6">
          {isSponsorship && (
            <div className="bg-rose-50/70 border border-rose-200/80 rounded-3xl p-7 shadow-sm">
              <div className="flex items-center gap-2 text-rose-700 font-bold text-sm mb-3">
                <Building2 size={18} aria-hidden="true" />
                <span>Sponsorluk Başvuru Rehberi</span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Değerlendirme sürecini hızlandırmak için mesajınızda şu bilgileri
                belirtmeniz yeterlidir:
              </p>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                <li>Kurum veya marka adı ile resmi web sitesi</li>
                <li>İlgilendiğiniz yerleşim alanı ve hedef yayın süresi</li>
                <li>Kampanya amacı veya tanıtılacak eğitim ürünü</li>
              </ul>
              <p className="mt-4 text-xs text-slate-500 leading-relaxed">
                Tüm ticari yerleşimler{" "}
                <strong className="text-slate-700">Sponsorlu içerik</strong>{" "}
                etiketiyle sunulur.{" "}
                <Link
                  href="/destek-verenler#kurumsal-sponsorluk"
                  className="font-semibold text-sky-700 hover:underline"
                >
                  Yerleşim detaylarını inceleyin
                </Link>
                .
              </p>
            </div>
          )}

          <div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-sm">
            <h2 className="text-2xl font-black text-slate-900 mb-6">
              İletişim Kanalları
            </h2>

            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-sky-50 text-sky-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Mail size={24} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">E-posta</h3>
                  <p className="text-slate-500 text-sm mb-1">
                    Tüm sorularınız ve destek için:
                  </p>
                  <a
                    href="mailto:iletisim@ogretmenbusra.com"
                    className="text-sky-600 font-bold hover:underline"
                  >
                    iletisim@ogretmenbusra.com
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <MapPin size={24} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Lokasyon</h3>
                  <p className="text-slate-500 text-sm mb-1">
                    Fiziksel ofisimiz bulunmamaktadır, tamamen uzaktan çalışan
                    bağımsız bir ekibiz.
                  </p>
                  <span className="text-emerald-700 font-bold text-sm">
                    Türkiye
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-sm">
            <h2 className="text-xl font-black text-slate-900 mb-2">
              Sosyal Medya Kanallarımız
            </h2>
            <p className="text-slate-500 text-sm mb-5">
              Yeni PDF etkinlikler ve eğitim haberleri için resmi kanallarımızı
              takip edebilirsiniz.
            </p>
            <SocialLinks variant="sidebar" />
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <Sparkles
              className="text-amber-400 mb-4"
              size={28}
              aria-hidden="true"
            />
            <h3 className="text-xl font-bold mb-2">Telif Hakları Uyarısı</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Platformumuzdaki içerikler öğretmenler tarafından tamamen
              gönüllülük esasıyla yüklenmektedir. Size ait telifli bir eser
              tespit ederseniz, URL bağlantısı ile birlikte bildirmeniz halinde
              içerik 24 saat içinde sistemden kaldırılacaktır.
            </p>
          </div>
        </aside>

        {/* Sağ Taraf: İletişim Formu */}
        <main className="flex-1 w-full">
          <ContactForm
            key={initialTopic ?? "default"}
            initialTopic={initialTopic}
          />
        </main>
      </div>
    </div>
  );
}
