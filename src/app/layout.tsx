import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

import Navbar from "@/shared/layout/Navbar";
import Footer from "@/shared/layout/Footer";
import CookieConsentBanner from "@/shared/layout/CookieConsentBanner";
import { CookieProvider } from "@/shared/providers/CookieProvider";
import AnalyticsWrapper from "@/shared/providers/AnalyticsWrapper";
import AdSenseLoader from "@/modules/advertising/components/AdSenseLoader";
import { AdvertisingConfigProvider } from "@/modules/advertising/components/AdvertisingConfigProvider";
import { getAdvertisingConfig } from "@/modules/advertising/services/advertising.service";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://ogretmenbusra.com"),
  title: {
    default: "Büşra Öğretmen | Eğitim Materyalleri ve Etkinlik Deposu",
    template: "%s | Büşra Öğretmen",
  },
  description: "Öğretmenler, öğrenciler ve veliler için ücretsiz etkinlik, ödev, konu anlatımı ve eğitim materyalleri arşivi.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const advertisingConfig = await getAdvertisingConfig();

  return (
    <html lang="tr">
      <body className={`${inter.className} min-h-screen flex flex-col bg-slate-50 text-slate-900`}>
        <CookieProvider>
          <AdvertisingConfigProvider config={advertisingConfig}>
            {/* Sadece Analytics izni (cookie.analytics === true) verildiğinde GA4 scriptini basar */}
            <AnalyticsWrapper />
            {/* Sadece Reklam izni (cookie.marketing === true) ve geçerli yayıncı ID varsa AdSense scriptini basar */}
            <AdSenseLoader />

            <Navbar />

            <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              {children}
            </main>

            <Footer />
            <CookieConsentBanner />
          </AdvertisingConfigProvider>
        </CookieProvider>
      </body>
    </html>
  );
}
