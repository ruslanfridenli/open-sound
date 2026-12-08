import { NextRequest, NextResponse } from "next/server";
import { archiveDownloadUrl, classifyLicense, safeText } from "@/lib/music";
import { demoTracks } from "@/lib/demo-tracks";
import type { SearchResponse, Track } from "@/types/music";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const JAMENDO_API = "https://api.jamendo.com/v3.0/tracks/";
const ARCHIVE_API = "https://archive.org/advancedsearch.php";
const JAMENDO_FIELDS = [
  "id", "name", "artist_name", "album_name", "duration", "image", "audio",
  "audiodownload", "audiodownload_allowed", "license_ccurl"
].join(",");
const PAGE_SIZE = 20;

interface SourcePage {
  tracks: Track[];
  hasMore: boolean;
}

function normalizedQuery(value: string): string {
  return safeText(value, "").replace(/[<>]/g, "").slice(0, 100);
}

function matchesSearch(track: Track, query: string): boolean {
  return `${track.title} ${track.artist} ${track.album ?? ""}`.toLowerCase().includes(query.toLowerCase());
}

function allowedSourceUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" &&
      (host === "jamendo.com" || host.endsWith(".jamendo.com"))
      ? url.toString()
      : "";
  } catch {
    return "";
  }
}

async function searchJamendo(query: string, sort: string, page: number, matchBy: "name" | "artist" | "tag"): Promise<SourcePage> {
  const clientId = process.env.JAMENDO_CLIENT_ID;
  if (!clientId) return { tracks: [], hasMore: false };
  const url = new URL(JAMENDO_API);
  const params = new URLSearchParams({
    client_id: clientId,
    format: "json",
    limit: String(Math.min(PAGE_SIZE * 2, 200)),
    offset: String((page - 1) * Math.min(PAGE_SIZE * 2, 200)),
    include: "musicinfo",
    type: "single albumtrack",
    audioformat: "mp31",
    audiodlformat: "mp32",
    order: "relevance",
    fields: JAMENDO_FIELDS
  });
  if (matchBy === "artist") {
    params.set("artist_name", query);
  } else if (matchBy === "tag") {
    params.set("tags", query);
  } else {
    params.set("namesearch", query);
  }
  if (sort === "popular") params.set("boost", "popularity_total");
  url.search = params.toString();

  const response = await fetch(url, { signal: AbortSignal.timeout(9000), next: { revalidate: 300 } });
  if (!response.ok) throw new Error(`Jamendo returned HTTP ${response.status}`);
  const payload = await response.json() as { results?: Array<Record<string, unknown>>; headers?: { status?: string } };
  if (!Array.isArray(payload.results)) throw new Error("Jamendo returned an unexpected response");

  const tracks = payload.results.flatMap((item): Track[] => {
    const licenseUrl = safeText(item.license_ccurl);
    const downloadUrl = allowedSourceUrl(item.audiodownload);
    const audioUrl = allowedSourceUrl(item.audio);
    const license = classifyLicense(licenseUrl);
    if (item.audiodownload_allowed !== true || !downloadUrl || !audioUrl || license.kind !== "cc") return [];
    return [{
      id: `jamendo-${safeText(item.id)}`,
      title: safeText(item.name, "Untitled"),
      artist: safeText(item.artist_name, "Unknown artist"),
      album: safeText(item.album_name),
      duration: Number(item.duration) || 0,
      imageUrl: safeText(item.image),
      audioUrl,
      downloadUrl,
      source: "jamendo",
      license: license.kind,
      licenseLabel: license.label,
      licenseUrl,
    }];
  });
  return { tracks, hasMore: payload.results.length === Math.min(PAGE_SIZE * 2, 200) };
}

async function searchArchive(query: string, sort: string, page: number): Promise<SourcePage> {
  const url = new URL(ARCHIVE_API);
  const safeQuery = query.replace(/[^\p{L}\p{N}\s-]/gu, " ").trim();
  const terms = [...new Set(safeQuery.split(/\s+/).filter(Boolean))].slice(0, 8);
  const searchExpression = terms.length
    ? `(${terms.map((term) => `"${term}"`).join(" OR ")})`
    : "mediatype:audio";
  url.searchParams.set("q", `${searchExpression} AND mediatype:audio AND format:MP3`);
  ["identifier", "title", "creator", "description", "licenseurl", "rights"].forEach((field) => url.searchParams.append("fl[]", field));
  url.searchParams.set("rows", String(PAGE_SIZE));
  url.searchParams.set("page", String(page));
  url.searchParams.set("output", "json");
  if (sort === "popular") url.searchParams.set("sort[]", "downloads desc");

  const response = await fetch(url, { signal: AbortSignal.timeout(10000), next: { revalidate: 300 } });
  if (!response.ok) throw new Error(`Internet Archive returned HTTP ${response.status}`);
  const payload = await response.json() as {
    response?: { docs?: Array<Record<string, unknown>>; numFound?: number };
  };
  const docs = payload.response?.docs;
  if (!Array.isArray(docs)) throw new Error("Internet Archive returned an unexpected response");

  const records = await Promise.all(docs.map(async (doc): Promise<Track | null> => {
    const identifier = safeText(doc.identifier);
    if (!/^[a-zA-Z0-9._-]{1,200}$/.test(identifier)) return null;
    try {
      const metaResponse = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`, {
        signal: AbortSignal.timeout(7000),
        next: { revalidate: 3600 }
      });
      if (!metaResponse.ok) return null;
      const metadata = await metaResponse.json() as {
        metadata?: Record<string, unknown>;
        files?: Array<Record<string, unknown>>;
      };
      const meta = metadata.metadata ?? {};
      const licenseUrl = safeText(meta.licenseurl ?? doc.licenseurl);
      const rights = safeText(meta.rights ?? doc.rights);
      const license = classifyLicense(licenseUrl, rights);
      if (license.kind === "unknown") return null;
      const mp3 = metadata.files?.find((file) => {
        const name = safeText(file.name);
        const format = safeText(file.format).toLowerCase();
        return name.toLowerCase().endsWith(".mp3") && format.includes("mp3") && file.source !== "metadata";
      });
      if (!mp3) return null;
      const filename = safeText(mp3.name);
      const downloadUrl = archiveDownloadUrl(identifier, filename);
      const imageUrl = `https://archive.org/services/img/${encodeURIComponent(identifier)}`;
      const durationText = safeText(meta.runtime ?? meta.duration ?? doc.runtime);
      const parsedDuration = durationText.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
      const durationValue = parsedDuration
        ? Number(parsedDuration[1] ?? 0) * 3600 + Number(parsedDuration[2]) * 60 + Number(parsedDuration[3])
        : Number(durationText);
      return {
        id: `archive-${identifier}-${filename}`,
        title: safeText(meta.title ?? doc.title, identifier),
        artist: safeText(meta.creator ?? doc.creator, "Internet Archive contributor"),
        duration: Number.isFinite(durationValue) && durationValue > 0 ? Math.round(durationValue) : 0,
        imageUrl,
        audioUrl: downloadUrl,
        downloadUrl,
        source: "archive",
        license: license.kind,
        licenseLabel: license.label,
        licenseUrl: licenseUrl || undefined,
        bitrate: Number(mp3.bitrate) || undefined,
        description: safeText(meta.description ?? doc.description)
      };
    } catch {
      return null;
    }
  }));
  return {
    tracks: records.filter((track): track is Track => track !== null),
    hasMore: (payload.response?.numFound ?? 0) > page * PAGE_SIZE
  };
}

export async function GET(request: NextRequest) {
  const query = normalizedQuery(request.nextUrl.searchParams.get("q") ?? "");
  const source = request.nextUrl.searchParams.get("source") ?? "all";
  const sort = request.nextUrl.searchParams.get("sort") ?? "relevance";
  const requestedPage = Number(request.nextUrl.searchParams.get("page") ?? "1");
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, 1000)
    : 1;
  if (!query || query.length < 2) {
    return NextResponse.json({
      tracks: [], demoMode: !process.env.JAMENDO_CLIENT_ID, warnings: [], page, hasMore: false
    } satisfies SearchResponse);
  }

  const includeJamendo = source === "all" || source === "jamendo";
  const includeArchive = source === "all" || source === "archive";
  const isGenre = ["ambient", "lo-fi", "classical", "synthwave", "jazz", "rock"].includes(query.toLowerCase());
  const settled = await Promise.allSettled([
    ...(includeJamendo
      ? [
          searchJamendo(query, sort, page, "name"),
          searchJamendo(query, sort, page, "artist"),
          ...(isGenre ? [searchJamendo(query, sort, page, "tag")] : [])
        ]
      : []),
    ...(includeArchive ? [searchArchive(query, sort, page)] : [])
  ]);
  const tracks = [...new Map(
    settled.flatMap((result) => result.status === "fulfilled" ? result.value.tracks : [])
      .map((track) => [track.id, track])
  ).values()];
  const hasMore = settled.some((result) => result.status === "fulfilled" && result.value.hasMore);
  const warnings = settled.flatMap((result) => result.status === "rejected"
    ? [result.reason instanceof Error ? result.reason.message : "A music source could not be reached."]
    : []);
  const demoMode = !process.env.JAMENDO_CLIENT_ID;

  if (page === 1 && !tracks.length && demoMode && includeJamendo) {
    const demos = demoTracks.filter((track) => matchesSearch(track, query));
    tracks.push(...(demos.length ? demos : demoTracks));
  }

  return NextResponse.json({ tracks, demoMode, warnings, page, hasMore } satisfies SearchResponse, {
    headers: { "Cache-Control": "private, max-age=60" }
  });
}
