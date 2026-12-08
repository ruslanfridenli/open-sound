export type MusicSource = "jamendo" | "archive" | "demo";
export type LicenseKind = "cc" | "public-domain" | "unknown";

export interface Track {
  id: string;
  title: string;
  artist: string;
  duration: number;
  imageUrl: string;
  audioUrl: string;
  downloadUrl: string;
  source: MusicSource;
  license: LicenseKind;
  licenseLabel: string;
  licenseUrl?: string;
  bitrate?: number;
  album?: string;
  description?: string;
}

export interface SearchResponse {
  tracks: Track[];
  demoMode: boolean;
  warnings: string[];
  page: number;
  hasMore: boolean;
}
