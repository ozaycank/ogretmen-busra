import Image from "next/image";

import {
  AD_SLOT_CONFIG,
  type AdSlotId,
} from "@/modules/advertising/config/ad-slots";

interface AdSlotProps {
  slot: AdSlotId;
  className?: string;
}

/**
 * Merkezi sponsor banner bileşeni.
 *
 * Sponsor yapılandırması etkin değilse hiçbir HTML üretmez.
 * Görsel yolları public/ altındaki yerel dosyalara yönelmelidir.
 * AdSense entegrasyonu Faz 3'te bu bileşene eklenecektir.
 */
export default function AdSlot({ slot, className = "my-8" }: AdSlotProps) {
  const configuration = AD_SLOT_CONFIG[slot];
  const sponsor = configuration.sponsor;

  if (!configuration.enabled || !sponsor) {
    return null;
  }

  // Konfigürasyon hatalarında dış bağlantı veya belirsiz görsel kaynağı üretme.
  const hasSafeHref = sponsor.href.startsWith("https://");
  const hasSafeImagePath =
    sponsor.imageSrc.startsWith("/") && !sponsor.imageSrc.startsWith("//");

  if (!hasSafeHref || !hasSafeImagePath) {
    return null;
  }

  return (
    <aside
      aria-label={`${sponsor.advertiserName} sponsorlu reklam alanı`}
      className={`${className} w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-sm`}
    >
      <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
        Sponsorlu içerik
      </p>

      <a
        href={sponsor.href}
        target="_blank"
        rel="sponsored noopener noreferrer"
        aria-label={`${sponsor.advertiserName} web sitesini yeni sekmede aç`}
        className="block overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
      >
        <Image
          src={sponsor.imageSrc}
          alt={sponsor.imageAlt}
          width={1200}
          height={300}
          sizes="(max-width: 768px) 100vw, 1152px"
          className="h-auto w-full object-contain"
        />
      </a>
    </aside>
  );
}
