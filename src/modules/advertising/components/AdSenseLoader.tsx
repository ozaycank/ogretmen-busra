"use client";

import { useEffect } from "react";
import Script from "next/script";

import {
  ADSENSE_PUBLISHER_ID,
  isAdSenseEnabled,
} from "@/modules/advertising/config/ad-slots";
import { useCookieConsent } from "@/shared/providers/CookieProvider";

/**
 * Google AdSense betik yükleyicisi.
 *
 * - NEXT_PUBLIC_ADSENSE_PUBLISHER_ID geçerli değilse hiçbir şey yüklemez.
 * - Kullanıcının reklam/pazarlama çerez rızası (preferences.marketing) yoksa çalışmaz.
 * - Eğitim platformu çocuk gizliliği kapsamında kişiselleştirilmemiş reklam
 *   (requestNonPersonalizedAds = 1) modunu zorunlu kılar.
 */
export default function AdSenseLoader() {
  const { preferences, isLoaded } = useCookieConsent();
  const publisherId = ADSENSE_PUBLISHER_ID;
  const shouldLoad =
    isLoaded &&
    preferences.marketing &&
    isAdSenseEnabled() &&
    publisherId !== null;

  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") {
      return;
    }

    if (shouldLoad) {
      const queue = (window.adsbygoogle = window.adsbygoogle || []);
      queue.requestNonPersonalizedAds = 1;
      queue.pauseAdRequests = 0;
      return;
    }

    if (window.adsbygoogle) {
      window.adsbygoogle.pauseAdRequests = 1;
    }
  }, [isLoaded, shouldLoad]);

  if (!shouldLoad || !publisherId) {
    return null;
  }

  return (
    <Script
      id="google-adsense-script"
      strategy="afterInteractive"
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`}
      crossOrigin="anonymous"
    />
  );
}
