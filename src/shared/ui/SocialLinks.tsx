import { ArrowUpRight } from "lucide-react";

import {
  SOCIAL_LINKS,
  type SocialPlatformId,
} from "@/shared/constants/social-links";

interface SocialLinksProps {
  variant: "footer" | "sidebar" | "grid";
}

const ICON_ACCENT_LIGHT: Record<SocialPlatformId, string> = {
  telegram: "bg-sky-50 text-sky-600",
  whatsapp: "bg-emerald-50 text-emerald-600",
  instagram: "bg-rose-50 text-rose-600",
  x: "bg-slate-100 text-slate-900",
};

const FOOTER_HOVER_ACCENT: Record<SocialPlatformId, string> = {
  telegram: "hover:border-sky-500/60 hover:text-sky-300",
  whatsapp: "hover:border-emerald-500/60 hover:text-emerald-300",
  instagram: "hover:border-rose-500/60 hover:text-rose-300",
  x: "hover:border-slate-500 hover:text-white",
};

function SocialIcon({
  platform,
  className = "h-4 w-4",
}: {
  platform: SocialPlatformId;
  className?: string;
}) {
  switch (platform) {
    case "telegram":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M21.94 4.66a1.5 1.5 0 0 0-1.6-.22L2.88 11.4a1.25 1.25 0 0 0 .1 2.34l4.38 1.37 1.69 5.26a1 1 0 0 0 1.65.41l2.44-2.36 4.44 3.25a1.5 1.5 0 0 0 2.35-.9L22.4 6.1a1.5 1.5 0 0 0-.46-1.44ZM9.74 14.23l8.18-5.19-6.48 6.4-.28 2.8-1.42-4.01Z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M12.04 2a9.94 9.94 0 0 0-8.6 14.92L2 22l5.25-1.38A9.95 9.95 0 1 0 12.04 2Zm0 18.14a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.11.82.83-3.03-.2-.31a8.22 8.22 0 1 1 6.96 3.85Zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.63.8-.78.96-.14.17-.29.19-.54.06a6.72 6.72 0 0 1-1.98-1.22 7.4 7.4 0 0 1-1.37-1.7c-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.34-.76-1.83-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.55c.13.16 1.73 2.65 4.2 3.71.59.25 1.04.4 1.4.52.59.19 1.12.16 1.54.1.47-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.16-.47-.29Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "x":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      );
  }
}

export default function SocialLinks({ variant }: SocialLinksProps) {
  if (variant === "footer") {
    return (
      <ul
        aria-label="Resmi sosyal medya kanallarımız"
        className="mt-5 flex flex-wrap items-center gap-2.5"
      >
        {SOCIAL_LINKS.map((item) => (
          <li key={item.id}>
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Büşra Öğretmen ${item.name} hesabını yeni sekmede aç`}
              className={`inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-800/60 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${FOOTER_HOVER_ACCENT[item.id]}`}
            >
              <SocialIcon platform={item.id} className="h-4 w-4 shrink-0" />
              <span>{item.name}</span>
            </a>
          </li>
        ))}
      </ul>
    );
  }

  if (variant === "sidebar") {
    return (
      <ul className="space-y-3">
        {SOCIAL_LINKS.map((item) => (
          <li key={item.id}>
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Büşra Öğretmen ${item.name} hesabını yeni sekmede aç`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 transition-colors hover:border-sky-200 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ICON_ACCENT_LIGHT[item.id]}`}
                >
                  <SocialIcon platform={item.id} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">
                    {item.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {item.handle}
                  </p>
                </div>
              </div>
              <ArrowUpRight
                size={16}
                aria-hidden="true"
                className="shrink-0 text-slate-400 transition-colors group-hover:text-sky-600"
              />
            </a>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {SOCIAL_LINKS.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Büşra Öğretmen ${item.name} kanalına yeni sekmede git`}
          className="group flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-6 shadow-sm transition-all hover:border-sky-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <div>
            <div className="mb-4 flex items-center justify-between">
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-2xl ${ICON_ACCENT_LIGHT[item.id]}`}
              >
                <SocialIcon platform={item.id} className="h-5 w-5" />
              </span>
              <ArrowUpRight
                size={17}
                aria-hidden="true"
                className="text-slate-400 transition-colors group-hover:text-sky-600"
              />
            </div>

            <h3 className="text-base font-bold text-slate-900">{item.name}</h3>
            <p className="mt-0.5 text-xs font-semibold text-slate-400">
              {item.handle}
            </p>
            <p className="mt-2.5 text-sm leading-6 text-slate-600">
              {item.description}
            </p>
          </div>

          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-sky-600 transition-colors group-hover:text-sky-700">
            {item.ctaLabel}
          </span>
        </a>
      ))}
    </div>
  );
}
