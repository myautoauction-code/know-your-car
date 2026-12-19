# Know Your Car — Website Design, Architecture & Operations Blueprint

> **Plain-English Overview:** This document is the single source of truth for building, styling, and operating **Know Your Car** — an independent, English-only **Malaysian Car Enthusiast Information Hub** connected to `@my.auto.auction` on TikTok. Every page uses the **official `MY.Auto.Auction` (`MAA`) blue-shield sedan logo** and matching **Cobalt Navy** palette, adapts cleanly for **PC and mobile**, includes a **RM 0 Google Sheets click & car-interest tracker**, and runs at **RM 0 / $0 per month**.

---

## 1. Brand Identity, Positioning & Zero-Cost Tech Stack

- **Brand Name:** Know Your Car
- **Companion Social Channel:** `@my.auto.auction` (TikTok)
- **Positioning:** A **car enthusiast information hub** built *by* a Malaysian car enthusiast *for* fellow Malaysian car enthusiasts — straight-talking, research-backed used-car buyer's guides, real Mudah.my / Carlist.my market context, ownership realities, and zero fluff. (Never framed as a "workshop dossier" or "service bulletin".)
- **Language:** English-only.
- **Core Stack (RM 0 / $0 Monthly Hosting & Build):**
  - **Framework:** Astro (Static Site Generation / fast zero-bloat pages)
  - **Styling:** Tailwind CSS v4 + locked **MAA Cobalt Navy** CSS custom properties
  - **Client-Side Search:** Fuse.js v7 (pre-built lightweight `/search-index.json` compiled at build time)
  - **Hosting & CDN:** Cloudflare Workers with Static Assets / Pages (free tier)
  - **PDF Hosting:** GitHub Releases (`guides-archive`, 100% card-free) or Cloudflare R2 (10 GB free, card on file)
  - **Analytics & Click Tracking:** Cloudflare Web Analytics (cookie-free) + `google-click-tracker.gs` (Google Sheets backend logging clicks & cars of interest)
  - **Newsletter:** Omitted for now (can be added later via Kit or Brevo)

---

## 2. Official `MY.Auto.Auction` (`MAA`) Blue-Shield Sedan Logo (Zero Deviation)

Rendered directly from the owner's official SVG with **`Archivo Black`** loaded into a crisp high-resolution **transparent PNG** (`public/images/maa-shield-logo.png`, `664×840` RGBA, exact `332:420` aspect ratio) so every browser and mobile device displays the identical mark with zero font fallback deviation:

- **Outer Shield Border:** Linear gradient `#60A5FA` → `#3B82F6` → `#1D4ED8`
- **Shield Fill:** Vertical gradient `#16223B` → `#0B1222`
- **Inner Frame:** `#3B82F6` at `0.28` opacity
- **Modern Sedan Silhouette:** `#F8FAFC` → `#CBD5E1`, `#0F172A` windows, `#60A5FA` headlight & wheel hub accents
- **Horizon Line:** `#3B82F6`
- **Monogram:** Bold white **`MAA`** (`Archivo Black`)
- **Companion Brand Lockup:** **`Know Your Car`** with subtitle **`MY.Auto.Auction • Car Enthusiast Hub`**

---

## 3. Locked Theme: MAA Cobalt Navy (Matched to Official Logo)

| CSS Variable | Locked Value | Role |
| :--- | :--- | :--- |
| `--accent` | `#2563eb` | Primary buttons, numbered `01`–`06` badges, active borders |
| `--accent-hover` | `#1d4ed8` | Button hover state |
| `--accent-soft` | `#60a5fa` | Inline links, eyebrow kickers, accent labels on dark navy surfaces |
| `--accent-rgb` | `59, 130, 246` | Subtle radial hero glow and card hover borders |
| `--bg-top` | `#1a2642` | Top backdrop gradient stop |
| `--bg-mid` | `#0f172a` | Mid backdrop gradient stop & card surface base |
| `--bg-deep` | `#070b16` | Deep header/footer/input backdrop gradient stop |

### Typography Stack
- **Headings, UI & Body:** `Inter` (weights 400–900, `tnum`, `cv05`, `cv08`)
- **Logo Monogram:** `Archivo Black` (baked into `public/images/maa-shield-logo.png`)
- **Prices, Mileage & Codes:** `JetBrains Mono` (`tabular-nums` for RM costs, mileage, years, OBD-II codes)

---

## 4. Strict Design & Content Bans

- **NO affiliate links or workshop referral links** anywhere in guides, checklists, or buttons.
- **NO glassmorphism** (ban `backdrop-filter: blur()`).
- **NO emoji bullets** (use white-on-blue numbered badges `01`, `02`, `03`, clean SVG icons, or typographic markers).
- **NO generic SaaS copy** or robotic "workshop dossier" / "service bulletin" tone.
- **NO logo or palette deviations** — keep `public/images/maa-shield-logo.png` and **MAA Cobalt Navy**.

---

## 5. Adaptive PC & Mobile Layout Rules

1. Sticky responsive header with mobile hamburger drawer (`md:hidden`) powered by external `/scripts/site-ui.js`.
2. Minimum `44px` tap targets on mobile buttons, inputs, dropdowns, and checklist rows.
3. Adaptive card grids (`1 col` → `2 col` → `3 col`) and internally scrolling `overflow-x-auto` tables (zero horizontal page overflow at `390px`).
4. Scrollable quick-jump pill bar on car guide pages (`Variants`, `What Goes Wrong`, `Owner Consensus`, `Running Costs`, `Rivals`, `Checklist`, `PDF Guide`).

---

## 6. Page Anatomy & Mandatory Routes

1. **`/`:** Enthusiast Hub Hero + live Fuse.js search + quick filters, conditional `homeLeaderboard` ad slot, Latest Car Guides grid, 3-pillar "Why This Hub Exists" strip, `@my.auto.auction` TikTok Spotlight.
2. **`/directory`:** Full Fuse.js searchable & filterable archive (`/search-index.json`, canonical `"model"` field, `threshold: 0.35`).
3. **`/cars/<slug>`:** Quick-Spec & Verdict Strip, Quick-Jump Bar, `01`–`06` enthusiast sections, conditional `carInArticle` ad slot, **`Download Full PDF Guide`** button, TikTok companion, Zero-Liability Disclaimer.
4. **Trust & AdSense-Ready Pages:** `/about`, `/contact`, `/privacy-policy`, `/disclaimer`.

---

## 7. Ad-Ready Layout (`src/config/ads.config.json`)

Fixed-height CLS=0 ad containers stay hidden by default (`"adsEnabled": false`) with zero empty gaps.

---

## 8. Frontend Security, CSP & Click-Tracking Privacy

1. **Zero `set:html` on external/LLM strings**; escape `<` as `\u003c` inside `application/ld+json`.
2. **External `'self'` UI script only:** `/scripts/site-ui.js` handles the mobile menu drawer, optional cookie banner, and aggregate click tracking so strict `script-src 'self'` CSP stays intact.
3. **URL Protocol Allowlist:** `https://` only (or safe `/assets/` paths without `..`, `//`, `\`, `%`, control chars), plus `rel="noopener noreferrer"`.
4. **Cloudflare `public/_headers` (single-line, `< 2,000` chars):**
   ```text
   /*
     X-Content-Type-Options: nosniff
     Referrer-Policy: strict-origin-when-cross-origin
     X-Frame-Options: DENY
     Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
     Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://www.tiktok.com; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https:; media-src 'self' https:; connect-src 'self' https://cloudflareinsights.com https://script.google.com https://script.googleusercontent.com; frame-src https://www.tiktok.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
   ```

---

## 9. Backend Click & Car-of-Interest Tracker (RM 0)

- **Backend Script:** `google-click-tracker.gs` (paste into a Google Sheet's **Extensions → Apps Script**, run `setupTrackerSheet()`, deploy as Web App with *Execute as: Me*, *Who has access: Anyone*).
- **Frontend Config:** `src/config/tracking.config.json` (`trackingEnabled: false` until the Web App URL is pasted in).
- **Tracked Events (cookie-free, zero PII):** `car_click`, `car_view`, `pdf_download`, `tiktok_click` — logging timestamp (MYT), event, car name/make/model/chassis/slug, page path, and coarse device (`Mobile` / `Desktop`).
- **Sheet Tabs:**
  - **`Car Summary`:** Automatically sorted leaderboard showing exact cars of interest (`Total Clicks`, `Card Clicks`, `Guide Views`, `PDF Downloads`, `TikTok Clicks`, `Last Activity (MYT)`).
  - **`Click Log`:** Chronological event log sanitized against spreadsheet formula injection.
