import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  // GitHub Pages serves this project at a sub-path (github.io/<repo-name>/), not the domain root, so
  // every asset reference needs that prefix — but ONLY for that specific deploy target. Gated behind
  // an explicit env var (set by .github/workflows/deploy-pages.yml) rather than just "is this a
  // production build", because `npm run dist:win` ALSO runs `vite build` under the hood, and the
  // Electron app (electron/main.cjs) serves dist/ at the root of its own app://roster/ address — it
  // would 404 every asset if this same sub-path prefix leaked into that build too. The workflow
  // passes the repo's own name rather than this file hard-coding it, so renaming the repo on GitHub
  // (it was Fire-Emblem-Fates-Unit-Planner) can't leave the deploy pointing at a dead path.
  base: process.env.PAGES_BASE ?? '/',
  // When the build was made, shown by the header's Check for update button (src/components/UpdateButton.tsx).
  define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString()) },
  // host: true binds the dev server to all network interfaces (not just localhost) so it's
  // reachable from a phone on the same Wi-Fi/LAN for mobile testing. allowedHosts lists the
  // Tailscale MagicDNS hostname too — Vite blocks any Host header it doesn't recognize by
  // default (DNS-rebinding protection), which otherwise rejects requests coming in through
  // `tailscale serve`'s reverse proxy even though the raw LAN IP is allowed.
  // Reads PORT so the harness can assign a free port when 5173 is already taken by another
  // session's dev server on this same machine — Vite doesn't honor PORT on its own.
  server: {
    host: true,
    port: process.env.PORT ? Number(process.env.PORT) : 5173,
    allowedHosts: ['grantpc.tailaa1e6c.ts.net'],
    // The desktop build (release/) and the game dumps (data-raw/) aren't the app's source: watching them only costs time, and
    // electron-builder locking release/'s files while it packs crashed the dev server (EBUSY).
    watch: { ignored: ['**/release/**', '**/data-raw/**'] },
  },
  // Same reasoning as `server` above, but for `vite preview` — needed to actually test the PWA's
  // offline/install behavior, since the dev server (`vite dev`) doesn't generate a real service
  // worker; only a production build (`vite build` + `vite preview`) does.
  preview: {
    host: true,
    allowedHosts: ['grantpc.tailaa1e6c.ts.net'],
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // The desktop app (`npm run dist:win` builds with --mode electron) has its files on disk, so it gets no
      // service worker: one would only keep a second copy of every file in its cache.
      disable: mode === 'electron',
      // Nothing updates on its own (the user's call, 2026-11-26): the new worker waits until "Update now" is tapped.
      registerType: 'prompt',
      // Default globPatterns only picked up the JS/CSS/HTML bundle and the 4 manifest icons (10
      // entries, ~635KB) — none of public/art/'s portrait PNGs, since those are plain copied
      // public-dir files rather than part of Rollup's own asset graph. Without them precached, the
      // app shell loads offline (it's cached) but every portrait image request just hits the dead
      // network and fails — confirmed: offline testing showed the app opening fine with every
      // portrait missing. Explicitly including png/webp brings the whole 4.3MB art folder (147
      // files) into the precache too, small enough to just cache all of it upfront rather than
      // only whichever portraits happened to be viewed before going offline.
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
      },
      manifest: {
        name: 'Fire Emblem Roster',
        short_name: 'FE Roster',
        description: 'Fire Emblem unit, marriage, pair-up, and inheritance planner',
        theme_color: '#7c3aed',
        background_color: '#16171d',
        display: 'standalone',
        // Relative (no leading slash) rather than root-absolute — a web app manifest resolves
        // relative URLs against the manifest file's OWN location, which already sits at whatever
        // the configured base is (domain root normally, a sub-path on GitHub Pages), so this way
        // the icons resolve correctly either way without needing to know `base` here too.
        // The "-v2" suffix on the "any"-purpose icons is load-bearing, not cosmetic: Chrome's
        // Android install flow bakes the icon into a signed package via a Google server that keeps
        // its OWN cache of the manifest/icon, entirely separate from this phone or GitHub's own CDN
        // — clearing local site data and reinstalling can't touch that cache at all. A same-named
        // fix (as the original icon-192.png/icon-512.png/apple-touch-icon.png swap was) can sit
        // stuck behind it indefinitely. A brand-new filename is the only way to guarantee every
        // cache layer (phone, CDN, and that minting server) sees a real cache miss instead of maybe
        // getting lucky. Bump the suffix again (v3, v4, ...) if the actual artwork ever changes
        // again — reusing an already-fixed name defeats the entire point.
        icons: [
          { src: 'icons/icon-192-v2.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512-v2.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}))
