# TensoFx V3 — Foundation

A mobile-first, installable web-app foundation for TensoFx Trading Intelligence. The visual direction and initial screen structure follow the supplied **App preview.pdf** reference.

## Included
- `index.html` — six-section application shell and screen content.
- `styles.css` — responsive dark navy / muted gold interface.
- `app.js` — navigation, market list filters, favourites, analyst prompt handling and locally saved preferences.
- `manifest.webmanifest` and `sw.js` — PWA metadata and basic offline shell caching.
- `assets/icon.svg` — app icon.
- `docs/BUILD_PLAN.md` — product scope and staged integration plan.

## Run locally
Open `index.html` in a modern browser for a basic preview. For PWA installation and service-worker behavior, serve the folder over HTTPS or localhost (for example, using a local static server).

## Deploy
This is a static site. It can be deployed from the repository root using Cloudflare Pages with no build command and output directory `/` (the repository root).

## Important integration status
This is a frontend foundation, not a connected trading system. It does **not** connect to TemplerFX MT5, fetch live prices, generate real signals, place orders, or authenticate users. The UI deliberately shows unavailable data rather than fabricating market prices or setups. The MT5 bridge, secure pairing, server-side validation, economic calendar provider, AI service, and persistent paper-trading engine are future integration stages.

Never put MT5 passwords, API secrets, or private tokens in frontend files. The eventual MT5 bridge should be read-only for market data and protected by server-side authentication.

## Branch workflow
Upload these files to the `v3-foundation` branch. Keep `main` unchanged until the foundation has been reviewed and tested.
