const ALLOWED_TIKTOK_HOSTS = new Set([
  "tiktok.com",
  "www.tiktok.com",
  "vm.tiktok.com",
  "vt.tiktok.com",
]);

export function sanitizeHttpsUrl(raw: string | undefined | null): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    if (u.protocol === "https:" && !u.username && !u.password) {
      return u.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function sanitizeTikTokUrl(raw: string | undefined | null): string | null {
  const safe = sanitizeHttpsUrl(raw);
  if (!safe) return null;
  try {
    const u = new URL(safe);
    if (ALLOWED_TIKTOK_HOSTS.has(u.hostname.toLowerCase())) {
      return safe;
    }
  } catch {
    return null;
  }
  return null;
}

export function sanitizeSlidePath(raw: string | undefined | null): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return null;
  if (trimmed.startsWith("/assets/")) {
    if (
      trimmed.length > "/assets/".length &&
      !trimmed.includes("..") &&
      !trimmed.includes("//") &&
      !trimmed.includes("\\") &&
      !trimmed.includes("%")
    ) {
      return trimmed;
    }
    return null;
  }
  return sanitizeHttpsUrl(trimmed);
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
