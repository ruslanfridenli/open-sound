import type { LicenseKind, MusicSource, Track } from "@/types/music";

export function safeText(value: unknown, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 500);
}

export function classifyLicense(licenseUrl: string, rights = ""): {
  kind: LicenseKind;
  label: string;
} {
  const normalizedRights = rights.toLowerCase();
  let licensePath = "";
  try {
    const url = new URL(licenseUrl);
    if (url.protocol === "https:" || url.protocol === "http:") {
      if (url.hostname.toLowerCase() === "creativecommons.org") licensePath = url.pathname.toLowerCase();
    }
  } catch {
    // License metadata is optional; unparseable values remain unverified.
  }
  if (
    /^\/publicdomain\/(?:zero|mark)\/\d+\.\d+\/?$/.test(licensePath) ||
    /^(?:(?:this work|this item) is )?public domain(?:[.;,].*)?$/i.test(normalizedRights)
  ) {
    return { kind: "public-domain", label: "Public domain" };
  }
  const licenseMatch = licensePath.match(/^\/licenses\/(by(?:-nc)?(?:-sa|-nd)?|by-sa|by-nd)\/\d+\.\d+\/?$/);
  const labels: Record<string, string> = {
    by: "CC BY",
    "by-sa": "CC BY-SA",
    "by-nd": "CC BY-ND",
    "by-nc": "CC BY-NC",
    "by-nc-sa": "CC BY-NC-SA",
    "by-nc-nd": "CC BY-NC-ND"
  };
  if (licenseMatch?.[1] && labels[licenseMatch[1]]) return { kind: "cc", label: labels[licenseMatch[1]] };
  return { kind: "unknown", label: "License not verified" };
}

export function archiveDownloadUrl(identifier: string, filename: string): string {
  return `https://archive.org/download/${encodeURIComponent(identifier)}/${filename
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

export function isCommerciallyAllowed(track: Track): boolean {
  return track.license === "public-domain" || track.licenseLabel === "CC BY" || track.licenseLabel === "CC BY-SA";
}

export function sourceLabel(source: MusicSource): string {
  if (source === "jamendo") return "Jamendo";
  if (source === "archive") return "Internet Archive";
  return "Demo";
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}
