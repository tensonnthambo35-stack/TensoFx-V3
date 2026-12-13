TensoFx V4 — Master Project Status

Repository: "tensonnthambo35-stack/TensoFx-V3"
Production branch: "main"
Production Worker: "tensofx-v4"
Worker URL: https://tensofx-v4.tensonnthambo35.workers.dev
Last checkpoint: 13 December 2026

«This document is the single source of truth for TensoFx V4 development. Update it after every major milestone. Only mark features complete when verified by testing or direct inspection.»

---

1. Project objective

Build TensoFx V4 as a mobile-first Forex trading assistant for TemplerFX MT5.

Core capabilities:

- Live market data.
- Technical analysis.
- Fundamental analysis.
- AI trading assistance.
- Trading signals.
- Paper trading.
- Performance tracking.
- Secure MT5 read-only connectivity.

TensoFx is an analytical assistant, not an autonomous live-trading system.

2. Infrastructure and architecture

Component| Current status
GitHub repository| Established
Production branch| "main"
Cloudflare Worker V4| Deployed
GitHub → Cloudflare automation| Working and user-confirmed
Cloudflare KV| Configured and operational
KV binding| "MARKET_DATA"
Cloudflare D1| Configured
Better Auth| Integrated
API authentication| Configured

Production Worker: "tensofx-v4"

Deployment configuration:

- Deploy command: "npx wrangler deploy"
- Root directory: "/"
- Production branch: "main"

Important infrastructure details:

KV namespace ID: "9fbfd8f5c9b24d4b841c5968c72cb579"

Never expose API keys, passwords or secret values in GitHub files.

3. MT5 bridge

Completed and verified

- TemplerFX MT5 installed.
- Demo account connected.
- TensoFxBridge Expert Advisor created.
- EA compiled with zero errors and zero warnings.
- Four instruments configured:
  - EURUSD
  - GBPUSD
  - USDJPY
  - USDCHF
- MT5 WebRequest permissions configured.
- API authentication corrected.
- Successful HTTP 200 response received.
- Cloudflare accepted four price records.
- MT5-to-Cloudflare market-data upload established.

Important limitations

The bridge currently transmits:

- Bid prices.
- Ask prices.
- Spread.
- Digits.
- Tick timestamps.

Historical OHLC candle data has not yet been established.

Do not claim that candle-based indicators are operational until candle data is implemented and tested.

Remaining verification

- Verify automatic price updates after the Forex market reopens.
- Confirm that the four instruments receive fresh broker prices.
- Confirm that timestamps update correctly.
- Confirm that the dashboard changes from STALE to LIVE when fresh data arrives.
- Verify continuous MT5-to-Cloudflare-to-frontend data flow.

4. Authentication and database

Completed according to project records

- Better Auth configured.
- D1 database migration completed.
- Four authentication tables created:
  - "user"
  - "session"
  - "account"
  - "verification"
- "/api/auth/get-session" tested and returned "null" without an authenticated session.
- Temporary migration endpoint removed.
- Migration secret removed.

Remaining verification

- Registration testing.
- Login testing.
- Logout testing.
- Session persistence testing.
- Confirm authentication remains functional after deployments.

Do not recreate completed migrations or temporary migration endpoints without checking the existing implementation.

5. Frontend development

Completed and verified

- Original frontend foundation established.
- Six-section navigation implemented:
  - Home
  - Markets
  - Analyst
  - Signals
  - Paper
  - Profile
- User preferences and watchlist functionality implemented.
- MT5 API polling implemented in "assets/app.js".
- Connection states implemented:
  - Checking
  - Live
  - Stale
  - Offline
- Bid/ask price rendering implemented.
- Profile connection diagnostics updated dynamically.
- Home saved-market-prices panel implemented.
- Home dashboard displays the last available market snapshot.
- Saved prices remain visible when the live connection is interrupted.
- LIVE and STALE status distinction implemented.
- Price age and last-upload information displayed.
- Empty-state handling implemented when no snapshot exists.
- Responsive styling for the Home price panel implemented.
- Frontend changes committed to "main".
- User tested the production dashboard and confirmed that saved prices are retained while the market is closed.

Current market-data behaviour

LIVE

- Indicates that recent market data is being received and the latest tick is fresh.

STALE

- Indicates that previously received prices remain available, but the data is no longer sufficiently fresh to be treated as live.

OFFLINE / NO DATA

- Indicates that no usable saved market snapshot is currently available or the service is unavailable.

Stale prices must remain reference-only. They must not be treated as current trading prices or used to generate verified trading setups.

Remaining frontend verification

- Verify fresh automatic price updates after market reopening.
- Verify LIVE/STALE transitions.
- Verify offline handling.
- Verify all six navigation sections in production.
- Confirm the latest production deployment remains functional.

6. UI and product blueprint

Primary design reference: "App preview.pdf"

Design identity:

- Dark navy/black background.
- Muted gold accent.
- White text.
- Mobile-first responsive layout.

Preserve the six-item navigation:

1. Home
2. Markets
3. Analyst
4. Signals
5. Paper
6. Profile

Approved features

Home

- Market sentiment.
- Market movers.
- Best opportunities.
- MT5 connection status.
- Saved market prices and last-known snapshot.

Markets

- Currency pairs.
- Watchlists.
- Live prices.
- Charts.
- Scanners.
- Spread monitoring.

Analyst

- Conversational AI assistant.
- Technical analysis.
- Fundamental analysis.
- Trading methodology explanations.

Signals

- Entry zone.
- Stop loss.
- Take profit.
- Risk/reward ratio.
- Timeframe.
- Signal expiry.

Paper trading

- Virtual balance.
- Equity.
- Margin.
- Profit/loss.
- Simulated spread, slippage and commissions.
- 48-hour automatic position closure.

Profile

- MT5 connection diagnostics.
- Broker information.
- Preferences.
- Risk settings.

Technical analysis additions

- EMA 20, 50 and 200.
- BOS.
- CHoCH.
- CRT.
- Support and resistance.
- Trendlines.

Fundamental analysis additions

- Economic calendar.
- News analysis.
- Currency impact classification.
- Fundamental AI briefs.

Performance centre

- Trading journal.
- Win rate.
- Profit factor.
- Drawdown.
- Exposure.

7. Outstanding development tasks

Immediate priorities

1. Complete end-to-end live-market validation after market reopening.
2. Confirm automatic MT5 price updates on the production dashboard.
3. Verify LIVE/STALE transitions using fresh and old price data.
4. Complete authentication testing.
5. Verify all six frontend sections.

Further development

6. Historical candle integration.
7. Chart workspace.
8. EMA and market structure analysis.
9. CRT implementation.
10. Economic calendar integration.
11. News and fundamental analysis.
12. AI technical analysis engine.
13. Signal generation and validation.
14. Paper trading engine.
15. Trading journal and performance centre.
16. PWA installation and mobile optimisation.

8. Security and development rules

- Never expose secrets or passwords.
- Keep API credentials in Cloudflare secrets and protected local configuration.
- Never modify working backend code unnecessarily.
- Inspect existing files before replacing them.
- Preserve working features when adding new ones.
- Avoid unnecessary paid Agent Runner usage.
- Prefer automated GitHub-to-Cloudflare deployments.
- Test changes before declaring them complete.
- Update this document after every major milestone.
- Make controlled changes one file at a time.
- Verify committed files before proceeding to the next development task.

9. New conversation handover protocol

Whenever development continues in a new conversation:

1. Read this document first.
2. Inspect the latest GitHub commit.
3. Check the latest Cloudflare deployment.
4. Identify the exact next unfinished task.
5. Never repeat completed work without a reason.
6. Never modify production resources based on assumptions.
7. Update this document when a milestone is verified.

10. Current next development objective

Milestone: Live Market Validation

The MT5-to-Cloudflare-to-frontend market-data pipeline has been established. The Home dashboard successfully retains the last received prices and distinguishes stale data from live data.

The next objective is to validate automatic fresh-price updates when the Forex market reopens.

After this milestone passes, proceed with historical candle integration and the technical analysis engine.

Do not restart the project.

Continue developing the existing TensoFx V4 implementation while preserving the established design, infrastructure and working features.
