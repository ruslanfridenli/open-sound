"use client";

import { useState } from "react";
import { Download, Heart, Pause, Play, Sparkles } from "lucide-react";
import type { Track } from "@/types/music";
import { formatDuration, sourceLabel } from "@/lib/music";
import { LicenseBadge } from "@/components/license-badge";
import { useAudioPlayer } from "@/components/audio-player-context";

function CoverArt({ track, active }: { track: Track; active: boolean }) {
  const [failed, setFailed] = useState(false);
  const cover = !failed && track.imageUrl ? (
    // Archive and Jamendo images are external source artwork.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={track.imageUrl} alt="" onError={() => setFailed(true)} />
  ) : (
    <div className={`cover-generated cover-${Math.abs(track.title.length + track.artist.length) % 5}`}>
      <Sparkles size={25} />
      <span>{track.title.slice(0, 1).toUpperCase()}</span>
    </div>
  );
  return <div className="cover-art">{cover}{active && <div className="cover-playing"><span /><span /><span /></div>}</div>;
}

export function TrackCard({
  track,
  queue,
  favorite,
  onFavorite,
  onDownload,
  downloading
}: {
  track: Track;
  queue: Track[];
  favorite: boolean;
  onFavorite: () => void;
  onDownload: () => void;
  downloading: boolean;
}) {
  const { currentTrack, isPlaying, playTrack, togglePlay } = useAudioPlayer();
  const active = currentTrack?.id === track.id;
  const unavailable = !track.audioUrl;

  return (
    <article className={`track-card ${active ? "track-active" : ""}`}>
      <div className="track-art-wrap">
        <CoverArt track={track} active={active && isPlaying} />
        <button
          className="art-play"
          disabled={unavailable}
          aria-label={active && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
          onClick={() => active ? togglePlay() : playTrack(track, queue)}
        >
          {active && isPlaying ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
        </button>
      </div>
      <div className="track-info">
        <div className="track-heading">
          <div className="track-names">
            <h3 title={track.title}>{track.title}</h3>
            <p title={track.artist}>{track.artist}</p>
          </div>
          <button className={`icon-button favorite-button ${favorite ? "is-favorite" : ""}`} onClick={onFavorite} aria-label={favorite ? "Remove from favorites" : "Add to favorites"}>
            <Heart size={17} fill={favorite ? "currentColor" : "none"} />
          </button>
        </div>
        <div className="track-tags">
          <span className={`source-tag source-${track.source}`}>{sourceLabel(track.source)}</span>
          <span className="quality-tag">{track.bitrate ? `${track.bitrate} kbps` : "MP3"}</span>
          <span className="duration-tag">{formatDuration(track.duration)}</span>
        </div>
        <div className="track-footer">
          <LicenseBadge kind={track.license} label={track.licenseLabel} />
          <button className="download-button" onClick={onDownload} disabled={downloading || !track.downloadUrl}>
            <Download size={14} /> {downloading ? "Saving…" : "Download"}
          </button>
        </div>
      </div>
    </article>
  );
}
