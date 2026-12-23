"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

import { useAdvertisingConfig } from "@/modules/advertising/components/AdvertisingConfigProvider";
import {
  AD_SLOT_CONFIG,
  ADSENSE_PUBLISHER_ID,
  isAdSenseEnabled,
  resolveSlotRuntime,
  type AdSlotId,
} from "@/modules/advertising/config/ad-slots";
import { useCookieConsent } from "@/shared/providers/CookieProvider";

interface AdSlotProps {
  slot: AdSlotId;
  className?: string;
}

/**
 * Merkezi reklam bileşeni.
 *
 * 1. Admin panelinden yönetilen doğrudan sponsor bannerı etkin ve yayın takvimi
 *    içindeyse öncelikli olarak gösterilir.
 * 2. Sponsor yoksa ve slot modu AdSense'e izin veriyorsa; yayıncı ID, ilgili
 *    slot ID ve kullanıcı rızası tamamsa CLS korumalı Google AdSense birimi gösterilir.
 * 3. Koşullar sağlanmıyorsa hiçbir HTML üretmez.
 */
export default function AdSlot({ slot, className = "my-8" }: AdSlotProps) {
  const { preferences, isLoaded } = useCookieConsent();
  const advertisingConfig = useAdvertisingConfig();
  const insRef = useRef<HTMLModElement | null>(null);
  const hasPushedRef = useRef(false);

  const staticConfig = AD_SLOT_CONFIG[slot];
  const resolved = resolveSlotRuntime(slot, advertisingConfig);
  const activeSponsor = resolved.activeSponsor;

  const publisherId = ADSENSE_PUBLISHER_ID;
  const adsenseSlotId = resolved.allowAdSense
    ? staticConfig.adsenseSlotId
    : null;

  const shouldRenderAdSense =
    !activeSponsor &&
    isLoaded &&
    preferences.marketing &&
    isAdSenseEnabled() &&
    publisherId !== null &&
    adsenseSlotId !== null;

  useEffect(() => {
    if (!shouldRenderAdSense) {
      hasPushedRef.current = false;
      return;
    }

    if (hasPushedRef.current || !insRef.current) {
      return;
    }

    if (insRef.current.getAttribute("data-adsbygoogle-status")) {
      hasPushedRef.current = true;
      return;
    }

    try {
      const queue = (window.adsbygoogle = window.adsbygoogle || []);
      queue.requestNonPersonalizedAds = 1;
      queue.pauseAdRequests = 0;
      queue.push({});
      hasPushedRef.current = true;
    } catch {
      // AdSense betiği reklam engelleyici veya ağ nedeniyle yüklenemezse akışı bozma.
    }
  }, [shouldRenderAdSense, adsenseSlotId]);

  if (activeSponsor) {
    return (
      <aside
        aria-label={`${activeSponsor.advertiserName} sponsorlu reklam alanı`}
        className={`${className} w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-sm print:hidden`}
      >
        <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          Sponsorlu içerik
        </p>

        <a
          href={activeSponsor.href}
          target="_blank"
          rel="sponsored noopener noreferrer"
          aria-label={`${activeSponsor.advertiserName} web sitesini yeni sekmede aç`}
          className="block overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
        >
          <Image
            src={activeSponsor.imageSrc}
            alt={activeSponsor.imageAlt}
            width={1200}
            height={300}
            sizes="(max-width: 768px) 100vw, 1152px"
            className="h-auto w-full object-contain"
          />
        </a>
      </aside>
    );
  }

  if (shouldRenderAdSense && publisherId && adsenseSlotId) {
    return (
      <aside
        aria-label="Reklam alanı"
        className={`${className} w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-sm print:hidden`}
      >
        <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
          Reklam
        </p>

        <div className="mx-auto flex min-h-[120px] w-full items-center justify-center overflow-hidden rounded-xl bg-slate-50/70 sm:min-h-[250px]">
          <ins
            ref={insRef}
            className="adsbygoogle block w-full"
            style={{ display: "block" }}
            data-ad-client={publisherId}
            data-ad-slot={adsenseSlotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      </aside>
    );
  }

  return null;
}
