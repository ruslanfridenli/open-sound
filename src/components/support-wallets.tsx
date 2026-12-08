"use client";

import { useState } from "react";
import { Check, Copy, Github, Heart, Music2, Sparkles } from "lucide-react";

const wallets = [
  { currency: "solana", symbol: "sol", address: "zQpgZ6nGigww7vYpz3Qqxb1BT44kqS567vFaLTeHagS" },
  { currency: "ethereum", symbol: "eth", address: "0x9c4fE1B2e9a1A9c22312c8296BB088Ca0e8F1B4e" },
  { currency: "bitcoin", symbol: "btc", address: "bc1p2jltk9ya9kyzv35d8kxn7mmg9jqkx66cqtgzqwe75zlr4v9jk4hsv468q7" }
];

export function SupportWallets() {
  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState("");

  const copyAddress = async (currency: string, address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopyError("");
      setCopied(currency);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopyError("could not copy the address. please select and copy it manually.");
    }
  };

  return (
    <main className="support-page">
      <a className="support-brand" href="/">
        <span className="brand-mark"><Music2 size={20} /></span>
        <span>open<span>sound</span></span>
      </a>

      <section className="support-card">
        <div className="support-icon"><Heart size={24} fill="currentColor" /></div>
        <span className="eyebrow">support · unterstützung</span>
        <h1>keep the music open.</h1>
        <p className="support-intro">this little project is made with care, for everyone who loves finding music.</p>

        <div className="support-languages">
          <section>
            <span className="language-label">deutsch</span>
            <p>wenn dir dieses projekt gefällt oder hilft, würde mir eine spende sehr viel bedeuten und dabei helfen, es weiterzuentwickeln. alternativ kannst du das projekt mit einem stern ⭐ im github-repository unterstützen. vielen dank!</p>
          </section>
          <section>
            <span className="language-label">english</span>
            <p>if you enjoy this tiny project, a small donation means a lot and helps keep it growing — or simply leave a star ⭐ on the github-repository. thank you!</p>
          </section>
        </div>

        <a className="github-star" href="https://github.com/ruslanfridenli/open-sound" target="_blank" rel="noreferrer">
          <Github size={17} /> star this project <Sparkles size={15} />
        </a>

        <div className="wallet-heading">
          <span className="language-label">crypto wallets</span>
          <span>copy an address to support the project</span>
        </div>
        <div className="wallet-list">
          {wallets.map((wallet) => (
            <div className="wallet-row" key={wallet.currency}>
              <span className={`wallet-symbol wallet-${wallet.symbol}`}>{wallet.symbol}</span>
              <div className="wallet-details">
                <strong>{wallet.currency}</strong>
                <code className="wallet-address">{wallet.address}</code>
              </div>
              <button className="wallet-copy" onClick={() => void copyAddress(wallet.currency, wallet.address)} aria-label={`copy ${wallet.currency} address`}>
                {copied === wallet.currency ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied === wallet.currency ? "copied" : "copy"}</span>
              </button>
            </div>
          ))}
        </div>
        {copyError && <p className="wallet-copy-error" role="status">{copyError}</p>}
        <p className="wallet-caution">please double-check the network and address before sending. crypto transfers can’t be reversed.</p>
      </section>

      <a className="support-back" href="/">← back to discovering music</a>
    </main>
  );
}
