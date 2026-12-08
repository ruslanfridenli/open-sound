"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AudioLines, CircleHelp, Disc3, Headphones, Heart, LoaderCircle, Music2, ShieldCheck, SlidersHorizontal, Sparkles, Waves } from "lucide-react";
import { AudioPlayer } from "@/components/audio-player";
import { HistoryDrawer } from "@/components/history-drawer";
import { SearchBar } from "@/components/search-bar";
import { TrackCard } from "@/components/track-card";
import { useAudioPlayer } from "@/components/audio-player-context";
import { isCommerciallyAllowed } from "@/lib/music";
import type { SearchResponse, Track } from "@/types/music";

const GENRES = ["ambient", "lo-fi", "classical", "synthwave", "jazz", "rock"];
type SourceFilter = "all" | "jamendo" | "archive";
type LicenseFilter = "all" | "commercial" | "public-domain";
type SortMode = "relevance" | "popular" | "duration";

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Keep the current session usable when browser storage is unavailable or full.
  }
}

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [source, setSource] = useState<SourceFilter>("all");
  const [license, setLicense] = useState<LicenseFilter>("all");
  const [sort, setSort] = useState<SortMode>("relevance");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [favorites, setFavorites] = useState<Track[]>([]);
  const [history, setHistory] = useState<Track[]>([]);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const { playTrack, currentTrack } = useAudioPlayer();
  const searchSequence = useRef(0);

  useEffect(() => {
    setFavorites(readStorage<Track[]>("open-sound-favorites", []));
    setHistory(readStorage<Track[]>("open-sound-history", []));
  }, []);

  const visibleTracks = useMemo(() => {
    let result = tracks.filter((track) => {
      if (source !== "all" && track.source !== source) return false;
      if (license === "commercial" && !isCommerciallyAllowed(track)) return false;
      if (license === "public-domain" && track.license !== "public-domain") return false;
      return true;
    });
    if (sort === "duration") result = [...result].sort((a, b) => a.duration - b.duration);
    return result;
  }, [tracks, source, license, sort]);

  const search = useCallback(async (term: string, requestedPage = 1, append = false) => {
    const requestId = ++searchSequence.current;
    const normalized = term.trim();
    setSubmittedQuery(normalized);
    setError("");
    if (!append) {
      setWarnings([]);
      setPage(1);
      setHasMore(false);
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    if (normalized.length < 2) {
      setTracks([]);
      setDemoMode(false);
      setLoading(false);
      setLoadingMore(false);
      return;
    }
    try {
      const params = new URLSearchParams({ q: normalized, source, sort, page: String(requestedPage) });
      const response = await fetch(`/api/search?${params}`);
      const data = await response.json() as SearchResponse & { error?: string };
      if (!response.ok) throw new Error(data.error || "Search failed. Please try again.");
      if (requestId !== searchSequence.current) return;
      setTracks((current) => append
        ? [...current, ...data.tracks.filter((track) => !current.some((item) => item.id === track.id))]
        : data.tracks);
      setDemoMode(data.demoMode);
      setWarnings((current) => append ? [...new Set([...current, ...data.warnings])] : data.warnings);
      setPage(data.page);
      setHasMore(data.hasMore);
    } catch (reason) {
      if (requestId !== searchSequence.current) return;
      setError(reason instanceof Error ? reason.message : "Something went wrong while searching.");
      if (!append) setTracks([]);
    } finally {
      if (requestId === searchSequence.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [source, sort]);

  useEffect(() => {
    if (query.trim().length < 2) {
      searchSequence.current += 1;
      setSubmittedQuery("");
      setTracks([]);
      setLoading(false);
      setLoadingMore(false);
      setPage(1);
      setHasMore(false);
      setDemoMode(false);
      setWarnings([]);
      setError("");
      return;
    }
    const timer = window.setTimeout(() => void search(query), 450);
    return () => window.clearTimeout(timer);
  }, [query, search]);

  const toggleFavorite = (track: Track) => {
    setFavorites((current) => {
      const updated = current.some((item) => item.id === track.id)
        ? current.filter((item) => item.id !== track.id)
        : [track, ...current].slice(0, 100);
      writeStorage("open-sound-favorites", updated);
      return updated;
    });
  };

  const handleDownload = async (track: Track) => {
    if (!track.downloadUrl || downloading) return;
    setDownloading(track.id);
    setToast("Preparing your download…");
    try {
      const params = new URLSearchParams({
        url: track.downloadUrl,
        filename: `${track.artist} - ${track.title}`
      });
      const response = await fetch(`/api/download?${params}`);
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error || "The download could not be started.");
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `${track.artist} - ${track.title}.mp3`.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "").slice(0, 180);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
      setHistory((current) => {
        const updated = [track, ...current.filter((item) => item.id !== track.id)].slice(0, 50);
        writeStorage("open-sound-history", updated);
        return updated;
      });
      setToast("Download started · Saved to your browser");
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : "Download failed. Please try again.");
    } finally {
      setDownloading(null);
      window.setTimeout(() => setToast(""), 3800);
    }
  };

  const playFromLibrary = (track: Track) => playTrack(track, [...favorites, ...history]);
  const isFavorite = (track: Track) => favorites.some((item) => item.id === track.id);
  const loadMore = () => {
    if (hasMore && !loadingMore) void search(query, page + 1, true);
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Open Sound home">
          <span className="brand-mark"><AudioLines size={21} /></span>
          <span className="brand-name">open<span>sound</span></span>
        </a>
        <div className="topbar-right">
          <a className="top-link" href="#how-it-works"><CircleHelp size={15} /> How it works</a>
          <a className="top-link" href="/support"><Heart size={14} /> Support</a>
          <button className="library-button" onClick={() => setDrawerOpen(true)}>
            <Heart size={15} /> Your library
            {favorites.length > 0 && <span className="library-count">{favorites.length}</span>}
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">SOUND WITHOUT THE STRINGS</span>
          <h1>Find your next<br /><span>favorite sound.</span></h1>
          <p className="hero-subtitle">A universe of music that’s free to play, share, and use.<br className="hidden sm:block" /> Discover independent artists and open archives.</p>
          <SearchBar value={query} onChange={setQuery} onSearch={(term) => {
            if (term.trim() === query.trim()) void search(term);
            else setQuery(term);
          }} />
          <div className="genre-row">
            <span className="genre-label">Try a vibe</span>
            {GENRES.map((genre) => <button key={genre} className={`genre-chip ${query.toLowerCase() === genre ? "selected" : ""}`} onClick={() => setQuery(genre)}>{genre}</button>)}
          </div>
          <div className="trust-strip">
            <span><ShieldCheck size={13} /> Openly licensed</span>
            <span><Headphones size={13} /> Preview before you download</span>
            <span><Disc3 size={13} /> Free forever</span>
          </div>
        </div>
      </section>

      <section className="results-section" aria-live="polite">
        <div className="results-topline">
          <div className="section-title">
            <span className="eyebrow">{submittedQuery ? "YOUR DISCOVERY" : "MADE FOR OPEN MINDS"}</span>
            <h2>{submittedQuery ? `Results for “${submittedQuery}”` : "A good place to start"} <span className="result-count">{!loading && visibleTracks.length ? `${visibleTracks.length} tracks` : ""}</span></h2>
          </div>
        </div>
        <div className="filter-row">
          <SlidersHorizontal size={14} color="#818795" />
          {([
            ["all", "All sources"], ["jamendo", "Jamendo"], ["archive", "Internet Archive"]
          ] as [SourceFilter, string][]).map(([value, label]) => (
            <button key={value} className={`filter-pill ${source === value ? "active" : ""}`} onClick={() => setSource(value)}>{label}</button>
          ))}
          <span className="filter-separator" />
          <select className="filter-select" aria-label="Filter by license" value={license} onChange={(event) => setLicense(event.target.value as LicenseFilter)}>
            <option value="all">Any open license</option>
            <option value="commercial">Commercial use allowed</option>
            <option value="public-domain">Public domain</option>
          </select>
          <select className="filter-select" aria-label="Sort tracks" value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
            <option value="relevance">Relevance</option>
            <option value="popular">Popularity</option>
            <option value="duration">Duration</option>
          </select>
        </div>

        {demoMode && <div className="notice notice-demo"><Sparkles size={13} style={{ display: "inline", marginRight: 6 }} />Demo mode is on. Add a free Jamendo client ID to enable live Jamendo results. Internet Archive results remain available.</div>}
        {warnings.map((warning) => <div key={warning} className="notice notice-warning">{warning} Other source results are still shown where available.</div>)}
        {error && <div className="notice notice-error">{error}</div>}

        {loading ? (
          <div className="loading-grid">{[1, 2, 3].map((item) => <div className="skeleton" key={item} />)}</div>
        ) : visibleTracks.length > 0 ? (
          <>
            <div className="result-grid">
              {visibleTracks.map((track) => (
                <TrackCard key={track.id} track={track} queue={visibleTracks} favorite={isFavorite(track)} onFavorite={() => toggleFavorite(track)} onDownload={() => void handleDownload(track)} downloading={downloading === track.id} />
              ))}
            </div>
            {hasMore && <button className="load-more-button" onClick={loadMore} disabled={loadingMore}>{loadingMore && <LoaderCircle size={15} className="inline-spin" />}{loadingMore ? "Loading…" : "Load more tracks"}</button>}
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">{submittedQuery ? <Music2 size={22} /> : <Waves size={22} />}</div>
            <h3>{submittedQuery ? "No verified open tracks found" : "Search the open music universe"}</h3>
            <p>{submittedQuery ? "Try a different title, artist, or genre. Only tracks with a verifiable Creative Commons or public-domain license are shown." : "Search by track, artist, or genre — or pick a vibe above to get started."}</p>
            {hasMore && <button className="load-more-button" onClick={loadMore} disabled={loadingMore}>{loadingMore && <LoaderCircle size={15} className="inline-spin" />}{loadingMore ? "Loading…" : "Search more results"}</button>}
          </div>
        )}
      </section>

      <section className="safety-note" id="how-it-works">
        <ShieldCheck size={14} />
        <span>Open Sound searches official Jamendo and Internet Archive catalogs. We only list tracks with a verified Creative Commons or public-domain license and an available MP3. Always review the linked license and attribution terms before reuse.</span>
      </section>
      <footer className="site-footer">
        <span>made for open-minded music lovers</span>
        <a href="/support"><Heart size={13} /> support · unterstützung</a>
      </footer>

      <HistoryDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} favorites={favorites} history={history} onPlay={playFromLibrary} onDownload={(track) => void handleDownload(track)} />
      <AudioPlayer onFavorite={(id) => {
        const track = favorites.find((item) => item.id === id) || history.find((item) => item.id === id) || tracks.find((item) => item.id === id);
        if (track) toggleFavorite(track);
      }} onDownload={() => { if (currentTrack) void handleDownload(currentTrack); }} isFavorite={Boolean(currentTrack && isFavorite(currentTrack))} />
      {toast && <div className="toast" role="status">{downloading && <LoaderCircle size={13} className="inline-spin" />} {toast}</div>}
    </main>
  );
}
