export type SocialPlatformId = "telegram" | "whatsapp" | "instagram" | "x";

export interface SocialLinkItem {
  id: SocialPlatformId;
  name: string;
  handle: string;
  description: string;
  ctaLabel: string;
  href: `https://${string}`;
}

export const SOCIAL_LINKS: readonly SocialLinkItem[] = [
  {
    id: "telegram",
    name: "Telegram",
    handle: "@ogretmenbusra",
    description: "Yeni PDF materyaller ve eğitim duyuruları anında kanalımızda.",
    ctaLabel: "Kanala katıl",
    href: "https://t.me/ogretmenbusra",
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    handle: "Resmi Kanal",
    description: "Güncel etkinlik ve haber bildirimlerini doğrudan takip edin.",
    ctaLabel: "Kanalı takip et",
    href: "https://whatsapp.com/channel/0029Vb9RRukBA1f4Ho86kM00",
  },
  {
    id: "instagram",
    name: "Instagram",
    handle: "@ogretmenbusracom",
    description: "Etkinlik görselleri, sınıf fikirleri ve haftalık paylaşımlar.",
    ctaLabel: "Takip et",
    href: "https://www.instagram.com/ogretmenbusracom/",
  },
  {
    id: "x",
    name: "X (Twitter)",
    handle: "@ogretmenbusraco",
    description: "MEB duyuruları, eğitim gündemi ve hızlı materyal bağlantıları.",
    ctaLabel: "Takip et",
    href: "https://x.com/ogretmenbusraco",
  },
] as const;

export const SOCIAL_SAME_AS_URLS: readonly string[] = SOCIAL_LINKS.map(
  (item) => item.href,
);

export function getSocialLink(id: SocialPlatformId): SocialLinkItem {
  const found = SOCIAL_LINKS.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Unknown social platform: ${id}`);
  }
  return found;
}

export function isSafeSocialUrl(url: string): boolean {
  const trimmed = url.trim();
  return trimmed.startsWith("https://") && !/\s/.test(trimmed);
}
