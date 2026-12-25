import { describe, expect, it } from "vitest";

import {
  getSocialLink,
  isSafeSocialUrl,
  SOCIAL_LINKS,
  SOCIAL_SAME_AS_URLS,
} from "./social-links";

describe("social-links constants", () => {
  it("contains all 4 official channels with valid HTTPS URLs and unique IDs", () => {
    expect(SOCIAL_LINKS).toHaveLength(4);

    const ids = new Set(SOCIAL_LINKS.map((item) => item.id));
    expect(ids.size).toBe(4);

    for (const item of SOCIAL_LINKS) {
      expect(isSafeSocialUrl(item.href)).toBe(true);
      expect(item.name.trim().length).toBeGreaterThan(0);
      expect(item.handle.trim().length).toBeGreaterThan(0);
      expect(item.description.trim().length).toBeGreaterThan(0);
    }
  });

  it("exposes exact official URLs for Organization sameAs structured data", () => {
    expect(SOCIAL_SAME_AS_URLS).toEqual([
      "https://t.me/ogretmenbusra",
      "https://whatsapp.com/channel/0029Vb9RRukBA1f4Ho86kM00",
      "https://www.instagram.com/ogretmenbusracom/",
      "https://x.com/ogretmenbusraco",
    ]);

    expect(getSocialLink("telegram").href).toBe("https://t.me/ogretmenbusra");
    expect(getSocialLink("whatsapp").href).toBe(
      "https://whatsapp.com/channel/0029Vb9RRukBA1f4Ho86kM00",
    );
    expect(getSocialLink("instagram").href).toBe(
      "https://www.instagram.com/ogretmenbusracom/",
    );
    expect(getSocialLink("x").href).toBe("https://x.com/ogretmenbusraco");
  });

  it("rejects insecure or malformed social URLs", () => {
    expect(isSafeSocialUrl("http://t.me/ogretmenbusra")).toBe(false);
    expect(isSafeSocialUrl("https://t.me/ogretmen busra")).toBe(false);
    expect(isSafeSocialUrl("javascript:alert(1)")).toBe(false);
  });
});
