"use client";

import { useState } from "react";
import { Download, Heart, Maximize2, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { useAudioPlayer } from "@/components/audio-player-context";
import { formatDuration } from "@/lib/music";

export function AudioPlayer({ onFavorite, onDownload, isFavorite }: { onFavorite: (id: string) => void; onDownload: () => void; isFavorite: boolean }) {
  const { currentTrack, isPlaying, togglePlay, playNext, playPrevious, currentTime, duration, seek, volume, setVolume } = useAudioPlayer();
  const [muted, setMuted] = useState(false);
  if (!currentTrack) return null;
  const progress = duration ? currentTime / duration * 100 : 0;

  return (
    <div className="player-shell">
      <div className="player-track">
        <div className="player-cover">{currentTrack.title.slice(0, 1).toUpperCase()}</div>
        <div className="player-track-copy">
          <strong title={currentTrack.title}>{currentTrack.title}</strong>
          <span title={currentTrack.artist}>{currentTrack.artist}</span>
        </div>
        <button className={`icon-button player-favorite ${isFavorite ? "is-favorite" : ""}`} onClick={() => onFavorite(currentTrack.id)} aria-label="Toggle favorite">
          <Heart size={16} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="player-controls">
        <div className="control-buttons">
          <button aria-label="Previous track" onClick={playPrevious}><SkipBack size={17} fill="currentColor" /></button>
          <button className="main-play" aria-label={isPlaying ? "Pause" : "Play"} onClick={togglePlay}>
            {isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
          </button>
          <button aria-label="Next track" onClick={playNext}><SkipForward size={17} fill="currentColor" /></button>
        </div>
        <div className="progress-row">
          <span>{formatDuration(currentTime)}</span>
          <input aria-label="Seek" type="range" min="0" max={duration || 1} value={Math.min(currentTime, duration || 1)} onChange={(event) => seek(Number(event.target.value))} style={{ "--range-progress": `${progress}%` } as React.CSSProperties} />
          <span>{formatDuration(duration || currentTrack.duration)}</span>
        </div>
      </div>
      <div className="player-volume">
        <button className="volume-button" onClick={() => { setMuted(!muted); setVolume(muted ? 0.8 : 0); }} aria-label={muted ? "Unmute" : "Mute"}>
          {muted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
        <input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={muted ? 0 : volume} onChange={(event) => { setMuted(false); setVolume(Number(event.target.value)); }} />
        <button className="player-download" aria-label="Download current track" onClick={onDownload} disabled={!currentTrack.downloadUrl}><Download size={16} /></button>
        <button className="expand-player" aria-label="Player options"><Maximize2 size={15} /></button>
      </div>
    </div>
  );
}
