# NEXCORE — Super-Heavyweight AI Platform (demo site)

Static, zero-build site: open `index.html` in any browser.

## Pages
| File | What |
|---|---|
| index.html | Landing: hero, features, model rate card, pricing, FAQ |
| chat.html | Chat playground — model picker, tools, thinking budget, streaming. **Demo mode** without a key; add any OpenAI-compatible key (OpenAI, Groq, OpenRouter, Together, Cerebras…) in ⚙ Settings to go live |
| image.html | Image Studio — flux generation up to 4K, batch, styles, aspect, seeds, history (works keyless via public flux endpoint) |
| api.html | API reference + live playground (runs real fetches with your key) + Python/TS/cURL samples |
| studio.html | Agent Studio — blueprint builder, tool toggles, guardrails, step trace |
| pricing.html | Plans + usage estimator + rate card |
| docs.html | Quickstart, auth, streaming, errors, webhooks |
| console.html | Dashboard: usage chart, API keys, model health, saved agents |

## Design system
- Clean neutral surfaces (light default / dark via 🌙 toggle, persisted in `nc_theme`), one accent color, no gradient/glow effects.
- Inter Variable (jsDelivr, self-served CSP), 1120px container, hairline borders, tabular-nums for data.
- `vercel.json` ships security headers: CSP, X-Frame-Options DENY, nosniff, referrer policy, Permissions-Policy, asset caching.
- All page logic lives in `js/page-*.js` (CSP-clean external scripts); inline `onclick` handlers are the one permitted inline script (documented limitation: full hardening needs nonce injection or handler externalization).

## Notes
- No build step, no dependencies: vanilla HTML/CSS/JS, one shared `css/styles.css` + `js/common.js`.
- Keys / agents / image history live in `localStorage` only — nothing leaves the browser.
- `nc_base` can point at any OpenAI-compatible `/v1` base URL.
