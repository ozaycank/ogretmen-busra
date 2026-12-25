import type { Metadata } from "next";
import Link from "next/link";
import SocialLinks from "@/shared/ui/SocialLinks";
import {
  ArrowRight,
  BookOpenCheck,
  FilePlus2,
  HeartHandshake,
  MessageCircle,
  Share2,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Projeye Destek Ol",
  description:
    "Büşra Öğretmen'in ücretsiz eğitim materyalleri platformuna gönüllü katkı yollarını keşfedin.",
  alternates: {
    canonical: "/destek-ol",
  },
  openGraph: {
    title: "Projeye Destek Ol | Büşra Öğretmen",
    description:
      "Ücretsiz eğitim kaynaklarının gelişmesine paylaşım, materyal katkısı ve geri bildirimle destek olun.",
    type: "website",
    url: "/destek-ol",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const siteUrl = "https://ogretmenbusra.com";
const shareText = encodeURIComponent(
  "Öğretmenler, öğrenciler ve veliler için ücretsiz eğitim materyalleri: https://ogretmenbusra.com",
);

export default function SupportPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Projeye Destek Ol | Büşra Öğretmen",
    url: `${siteUrl}/destek-ol`,
    description:
      "Büşra Öğretmen platformuna gönüllü ve parasal olmayan katkı yolları.",
  };

  return (
    <div className="mx-auto max-w-6xl space-y-12 pb-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <nav
        aria-label="Sayfa konumu"
        className="flex items-center gap-2 pt-2 text-sm font-medium text-slate-500"
      >
        <Link href="/" className="transition-colors hover:text-sky-600">
          Ana Sayfa
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-900">Projeye Destek Ol</span>
      </nav>

      <section className="relative overflow-hidden rounded-[2.5rem] border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-rose-50 p-8 shadow-sm md:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-sky-200/40 blur-3xl"
        />
        <div className="relative z-10 max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/80 px-4 py-2 text-sm font-semibold text-sky-700">
            <HeartHandshake size={17} aria-hidden="true" />
            Eğitimde dayanışma
          </div>

          <h1 className="text-3xl font-black leading-tight tracking-tight text-slate-900 sm:text-4xl md:text-5xl">
            Ücretsiz eğitim kaynaklarının gelişmesine birlikte katkı sağlayalım.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600 md:text-lg">
            Büşra Öğretmen; öğretmenlerin, öğrencilerin ve velilerin eğitim
            materyallerine kolayca ulaşabilmesi için geliştirilen bir paylaşım
            platformudur. Bu çalışmanın büyümesine para ödemeden de destek
            olabilirsiniz.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/materyal-ekle"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e11d48] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#be123c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
            >
              Materyal Paylaş
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link
              href="/iletisim"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition-colors hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2"
            >
              Bize Ulaşın
              <MessageCircle size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="space-y-6" aria-labelledby="support-ways-title">
        <header className="max-w-2xl">
          <p className="mb-2 text-sm font-bold text-sky-700">Nasıl katkı sağlayabilirsiniz?</p>
          <h2
            id="support-ways-title"
            className="text-2xl font-black tracking-tight text-slate-900 md:text-3xl"
          >
            Küçük katkılar, büyük bir paylaşım ağı oluşturur.
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            Platformun gelişmesine yardımcı olmak için aşağıdaki gönüllü
            katkı yollarından yararlanabilirsiniz.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <article className="rounded-3xl border border-slate-100 bg-white p-7 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
              <Share2 size={24} aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Platformu paylaşın</h3>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              Büşra Öğretmen’i meslektaşlarınıza, öğrencilerinize ve velilere
              önererek ücretsiz kaynakların daha fazla kişiye ulaşmasını
              sağlayabilirsiniz.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={`https://wa.me/?text=${shareText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-bold text-sky-600 transition-colors hover:text-sky-700 hover:underline"
              >
                WhatsApp’ta paylaş ↗
              </a>
              <a
                href={`mailto:?subject=${encodeURIComponent("Ücretsiz eğitim materyalleri")}&body=${shareText}`}
                className="text-sm font-bold text-sky-600 transition-colors hover:text-sky-700 hover:underline"
              >
                E-posta ile paylaş ↗
              </a>
            </div>
          </article>

          <article className="rounded-3xl border border-slate-100 bg-white p-7 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <FilePlus2 size={24} aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Özgün materyal paylaşın</h3>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              Kendi hazırladığınız veya paylaşma iznine sahip olduğunuz eğitim
              materyallerini ekleyerek diğer öğretmenlerin çalışmalarına katkı
              sağlayabilirsiniz.
            </p>
            <Link
              href="/materyal-ekle"
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-sky-600 transition-colors hover:text-sky-700"
            >
              Materyal ekle <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </article>

          <article className="rounded-3xl border border-slate-100 bg-white p-7 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <MessageCircle size={24} aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Geri bildirim gönderin</h3>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              Eksik gördüğünüz alanları, yeni özellik fikirlerinizi veya
              yaşadığınız sorunları bize ileterek platformun gelişmesine
              yardımcı olabilirsiniz.
            </p>
            <Link
              href="/iletisim?konu=geri-bildirim"
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-sky-600 transition-colors hover:text-sky-700"
            >
              Görüşünüzü iletin <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </article>

          <article className="rounded-3xl border border-slate-100 bg-white p-7 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <BookOpenCheck size={24} aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Eğitimde iş birliği yapın</h3>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              Eğitim alanında çalışan kurumlar, yayınevleri ve eğitim
              teknolojisi girişimleri iş birliği önerilerini bizimle
              paylaşabilir.
            </p>
            <Link
              href="/iletisim?konu=sponsorluk"
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-sky-600 transition-colors hover:text-sky-700"
            >
              İş birliği için iletişim <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </article>
        </div>
      </section>

      <section className="space-y-6" aria-labelledby="official-channels-title">
        <header className="max-w-2xl">
          <p className="mb-2 text-sm font-bold text-sky-700">
            Resmi kanallarımız
          </p>
          <h2
            id="official-channels-title"
            className="text-2xl font-black tracking-tight text-slate-900 md:text-3xl"
          >
            Yeni materyal ve haberleri anında takip edin.
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            Sosyal medya kanallarımıza katılarak paylaşımlarımızı meslektaşlarınızla
            buluşturabilir, yeni ücretsiz içeriklerden ilk siz haberdar olabilirsiniz.
          </p>
        </header>

        <SocialLinks variant="grid" />
      </section>

      <section className="rounded-3xl border border-slate-200 bg-slate-50 p-7 md:p-9">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm">
            <ShieldCheck size={23} aria-hidden="true" />
          </div>
          <div className="max-w-3xl">
            <h2 className="text-lg font-bold text-slate-900">Şeffaflık bilgilendirmesi</h2>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              Bu sayfa şu anda yalnızca gönüllü ve parasal olmayan katkı
              yollarını sunmaktadır. Büşra Öğretmen şu an bağış, havale/EFT
              veya kartla ödeme tahsil etmemektedir. İleride mali destek
              seçeneği sunulması halinde, ilgili yöntem ve gerekli
              bilgilendirmeler ayrıca yayımlanacaktır. Platformdaki temel
              eğitim materyallerine erişim ücretsizdir; destek vermek
              zorunlu değildir.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] border border-slate-100 bg-white p-7 shadow-sm md:p-9">
        <div className="max-w-3xl">
          <h2 className="text-2xl font-black text-slate-900">Sorularınız mı var?</h2>
          <p className="mt-3 leading-7 text-slate-600">
            Destek yolları, materyal paylaşımı veya kurumsal iş birlikleri
            hakkında bize ulaşabilirsiniz.
          </p>
          <Link
            href="/iletisim"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            İletişim sayfasına git <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
