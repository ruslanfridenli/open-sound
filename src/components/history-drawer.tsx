"use client";

import { useEffect } from "react";
import { Download, Heart, Music2, X } from "lucide-react";
import type { Track } from "@/types/music";
import { formatDuration } from "@/lib/music";

export function HistoryDrawer({
  open,
  onClose,
  favorites,
  history,
  onPlay,
  onDownload
}: {
  open: boolean;
  onClose: () => void;
  favorites: Track[];
  history: Track[];
  onPlay: (track: Track) => void;
  onDownload: (track: Track) => void;
}) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  return (
    <>
      {open && <button className="drawer-scrim" aria-label="Close library" onClick={onClose} />}
      <aside className={`history-drawer ${open ? "drawer-open" : ""}`} aria-hidden={!open}>
        <div className="drawer-heading">
          <div><span className="eyebrow">YOUR COLLECTION</span><h2>Library</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close library"><X size={19} /></button>
        </div>
        <section className="drawer-section">
          <h3><Heart size={15} /> Favorites <span>{favorites.length}</span></h3>
          {favorites.length ? favorites.map((track) => (
            <div className="drawer-track" key={track.id}>
              <button className="drawer-track-main" onClick={() => onPlay(track)}><Music2 size={16} /><span><b>{track.title}</b><small>{track.artist}</small></span></button>
              <button className="drawer-action" onClick={() => onDownload(track)} aria-label={`Download ${track.title}`}><Download size={15} /></button>
            </div>
          )) : <p className="drawer-empty">Save a track with the heart icon and it will live here.</p>}
        </section>
        <section className="drawer-section">
          <h3><Download size={15} /> Download history <span>{history.length}</span></h3>
          {history.length ? history.map((track) => (
            <div className="drawer-track" key={track.id}>
              <button className="drawer-track-main" onClick={() => onPlay(track)}><Music2 size={16} /><span><b>{track.title}</b><small>{track.artist} · {formatDuration(track.duration)}</small></span></button>
              <button className="drawer-action" onClick={() => onDownload(track)} aria-label={`Download ${track.title}`}><Download size={15} /></button>
            </div>
          )) : <p className="drawer-empty">Your downloaded tracks will appear here.</p>}
        </section>
        <p className="privacy-note">Stored only in this browser. No account needed.</p>
      </aside>
    </>
  );
}
