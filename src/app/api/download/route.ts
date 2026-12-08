import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REDIRECTS = 4;

function isAllowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return host === "jamendo.com" || host.endsWith(".jamendo.com") ||
    host === "archive.org" || host.endsWith(".archive.org");
}

function validateTarget(value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("The audio link is not a valid URL.");
  }
  if (url.protocol !== "https:" || !isAllowedHost(url.hostname) || url.username || url.password || (url.port && url.port !== "443")) {
    throw new Error("Downloads are only allowed from official Jamendo and Internet Archive audio hosts.");
  }
  return url;
}

function safeFilename(value: string): string {
  const normalized = value.normalize("NFKC").replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  const base = normalized.replace(/\.mp3$/i, "").slice(0, 140) || "open-sound-track";
  return `${base}.mp3`;
}

async function fetchAudio(target: URL): Promise<Response> {
  let current = target;
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
    const response = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(30000),
      headers: { "User-Agent": "OpenSound/1.0 (legal open-music downloader)" }
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || redirects === MAX_REDIRECTS) throw new Error("The audio host redirected too many times.");
      current = validateTarget(new URL(location, current).toString());
      continue;
    }
    return response;
  }
  throw new Error("Unable to reach the audio file.");
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url") ?? "";
  const filename = safeFilename(request.nextUrl.searchParams.get("filename") ?? "");
  try {
    const target = validateTarget(rawUrl);
    const upstream = await fetchAudio(target);
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: `The audio host returned HTTP ${upstream.status}.` }, { status: 502 });
    }
    const contentType = upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
    if (!contentType.startsWith("audio/") && contentType !== "application/octet-stream") {
      await upstream.body.cancel();
      return NextResponse.json({ error: "The selected source did not return an audio file." }, { status: 415 });
    }
    const headers = new Headers({
      "Content-Type": contentType === "application/octet-stream" ? "audio/mpeg" : contentType,
      "Content-Disposition": `attachment; filename="${filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "")}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store"
    });
    const length = upstream.headers.get("content-length");
    if (length && /^\d+$/.test(length)) headers.set("Content-Length", length);
    return new Response(upstream.body, { status: 200, headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to download this audio file.";
    const status = message.startsWith("Downloads are only") || message.startsWith("The audio link") ? 400 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
