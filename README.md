# open sound

open sound is a dark, responsive music discovery app for finding tracks with a verifiable creative commons or public-domain license. it searches jamendo and the internet archive, previews available audio, and routes mp3 downloads through a same-origin, allowlisted next.js endpoint.

## run locally

requirements: node.js 20.9 or newer and npm.

1. copy `.env.example` to `.env.local`.
2. to enable jamendo, register for a free developer account at [developer.jamendo.com](https://developer.jamendo.com/v3.0), create an application, then add its client id:

   ```dotenv
   JAMENDO_CLIENT_ID=your_client_id
   ```

   without a client id, the app shows clearly labeled, non-playable sample records when live search has no results. internet archive search still works.
3. install dependencies and start next.js:

   ```bash
   npm install
   npm run dev
   ```

4. open [http://localhost:3000](http://localhost:3000).

for a production build, run `npm run build` and then `npm start`.

## music sources and licensing

- **jamendo:** searches track titles, artist names, and genre tags via the official v3.0 api. only tracks with `audiodownload_allowed` and a recognized creative commons license are listed.
- **internet archive:** uses the advanced search api, filters for audio and mp3, and checks each item's metadata for a recognized public-domain or creative commons license before listing it.
- results are paginated, so you can keep exploring beyond the first batch. older recordings are included when the source provides a verifiable license.
- `/api/download` only accepts https urls on official `jamendo.com` and `archive.org` hosts, validates every redirect, and streams audio with attachment headers.

license labels are a guide, not legal advice. check the original source's license and attribution requirements before reuse. music with an unverified license is intentionally excluded.

## support · unterstützung

wenn dir dieses projekt gefällt oder hilft, würde mir eine spende sehr viel bedeuten und dabei helfen, es weiterzuentwickeln. alternativ kannst du das projekt mit einem stern ⭐ im [github-repository](https://github.com/ruslanfridenli/open-sound) unterstützen. vielen dank!

if you enjoy this tiny project, a small donation means a lot and helps keep it growing — or simply leave a star ⭐ on the [github repository](https://github.com/ruslanfridenli/open-sound). thank you!

- **solana:** `zQpgZ6nGigww7vYpz3Qqxb1BT44kqS567vFaLTeHagS`
- **ethereum:** `0x9c4fE1B2e9a1A9c22312c8296BB088Ca0e8F1B4e`
- **bitcoin:** `bc1p2jltk9ya9kyzv35d8kxn7mmg9jqkx66cqtgzqwe75zlr4v9jk4hsv468q7`

please double-check the network and address before sending. crypto transfers can’t be reversed.

## project structure

```text
src/
  app/
    api/search/route.ts       jamendo and archive search proxy
    api/download/route.ts     allowlisted audio download endpoint
    support/page.tsx          donation and support page
    globals.css               responsive dark ui
    layout.tsx                app metadata and global player provider
    page.tsx                  search, filters, favorites, and history
  components/
    audio-player-context.tsx  shared player state and queue
    audio-player.tsx          persistent bottom player
    history-drawer.tsx        local favorites and download history
    license-badge.tsx         license indicator
    search-bar.tsx            keyboard-accessible search
    support-wallets.tsx       copyable donation addresses
    track-card.tsx            track details and actions
```

favorites and download history stay in the browser's local storage. no account or database is used.
