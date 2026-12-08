"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X, ArrowUpRight } from "lucide-react";

const GENRES = ["ambient", "lo-fi", "classical", "synthwave", "jazz", "rock"];

export function SearchBar({
  value,
  onChange,
  onSearch
}: {
  value: string;
  onChange: (value: string) => void;
  onSearch: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  useEffect(() => {
    const term = value.trim().toLowerCase();
    if (!term) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      setSuggestions(GENRES.filter((genre) => genre.includes(term) && genre !== term).slice(0, 4));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [value]);

  const submit = (query: string) => {
    onChange(query);
    onSearch(query);
    setOpen(false);
  };

  return (
    <div className="search-wrap">
      <div className="search-box">
        <Search className="search-icon" size={20} />
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit(value);
          }}
          placeholder="Search tracks, artists, or a mood..."
          aria-label="Search tracks, artists, or genres"
        />
        {value ? (
          <button aria-label="Clear search" className="clear-search" onClick={() => { onChange(""); onSearch(""); inputRef.current?.focus(); }}>
            <X size={17} />
          </button>
        ) : (
          <kbd className="shortcut">⌘ K</kbd>
        )}
        <button className="search-submit" onClick={() => submit(value)} aria-label="Search">
          <ArrowUpRight size={18} />
        </button>
      </div>
      {open && suggestions.length > 0 && (
        <div className="suggestions">
          <p>Suggestions</p>
          {suggestions.map((suggestion) => (
            <button key={suggestion} onMouseDown={(event) => event.preventDefault()} onClick={() => submit(suggestion)}>
              <Search size={14} /> {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
