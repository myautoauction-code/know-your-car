# Know Your Car — Website Design, Architecture & Operations Blueprint

> **Plain-English Overview:** This document is the single source of truth for building, styling, and operating **Know Your Car** — an independent, English-only **Malaysian Car Enthusiast Information Hub** connected to `@my.auto.auction` on TikTok. Every page adopts the **`kyc-tiktok` dark luxury brochure design system**, the **official inline vector `MY.Auto.Auction` (`MAA`) shield logo**, an **adaptive PC and mobile layout**, and zero ongoing hosting cost (**RM 0 / $0 per month**).

---

## 1. Brand Identity, Positioning & Zero-Cost Tech Stack

- **Brand Name:** Know Your Car
- **Companion Social Channel:** `@my.auto.auction` (TikTok)
- **Positioning:** A **car enthusiast information hub** built *by* a Malaysian car enthusiast *for* fellow Malaysian car enthusiasts — straight-talking, research-backed used-car buyer's guides, real Mudah.my / Carlist.my market context, ownership realities, and zero fluff. (Never framed as a "workshop dossier" or "service bulletin".)
- **Language:** English-only.
- **Core Stack (RM 0 / $0 Monthly Hosting & Build):**
  - **Framework:** Astro (Static Site Generation / fast zero-bloat pages)
  - **Styling:** Tailwind CSS v4 + `kyc-tiktok` CSS custom property theme tokens
  - **Client-Side Search:** Fuse.js v7 (pre-built lightweight `/search-index.json` compiled at build time)
  - **Hosting & CDN:** Cloudflare Workers with Static Assets / Pages (free tier)
  - **PDF Hosting:** GitHub Releases (`guides-archive`, 100% card-free) or Cloudflare R2 (10 GB free, card on file)
  - **Analytics:** Cloudflare Web Analytics (cookie-free, $0)
  - **Newsletter:** Omitted for now (can be added later via Kit or Brevo)

---

## 2. Official `MY.Auto.Auction` (`MAA`) Inline Vector SVG Logo

Always embed the official `MAA` shield logo as an **inline vector `<svg>`** (never an external `<img>` path) inside the header and footer (using unique `<linearGradient>` IDs whenever multiple instances render on the same page):

- `viewBox="34 10 332 420"`
- Outer dark navy gradient shield (`#1E293B` → `#090F1E`) with metallic silver-slate stroke (`#F8FAFC` → `#94A3B8` → `#E2E8F0`)
- Subtle inner border (`rgba(255,255,255,0.28)`), crisp top chevron (`#F8FAFC`), bold centered **`MAA`**, horizontal highlight bar (`#F8FAFC`), bottom chevron (`#CBD5E1`)
- Companion brand lockup: **`Know Your Car`** with subtitle **`MY.Auto.Auction • Car Enthusiast Hub`**

---

## 3. `kyc-tiktok` Dynamic Color Themes & Typography

Keep the adaptive layout geometry consistent and swap **only** the `:root` / `[data-theme="..."]` CSS variables across all 7 official `kyc-tiktok` dark luxury brochure palettes (default: **`electric-cobalt`**):

| Theme ID | Display Name | `--accent` | `--accent-soft` | `--accent-rgb` | `--bg-top` → `--bg-mid` → `--bg-deep` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `electric-cobalt` *(Default)* | Electric Cobalt | `#2563eb` | `#93c5fd` | `37, 99, 235` | `#071326` → `#0e2242` → `#040a14` |
| `royal-teal` | Royal Teal | `#0f766e` | `#5eead4` | `15, 118, 110` | `#041b1d` → `#0b3438` → `#020c0d` |
| `slate-emerald` | Slate Emerald | `#059669` | `#6ee7b7` | `5, 150, 105` | `#182232` → `#273549` → `#0e1522` |
| `emerald-green` | Emerald Green | `#059669` | `#6ee7b7` | `5, 150, 105` | `#041a14` → `#083428` → `#020c09` |
| `crimson-rose` | Crimson Rose | `#e11d48` | `#fda4af` | `225, 29, 72` | `#1c0810` → `#380f1f` → `#0b0408` |
| `burnt-orange` | Burnt Orange | `#c2410c` | `#fdba74` | `194, 65, 12` | `#1b0b05` → `#36180a` → `#0b0502` |
| `royal-violet` | Royal Violet | `#7c3aed` | `#c4b5fd` | `124, 58, 237` | `#110824` → `#221247` → `#070410` |

### Typography Stack
| Role | Font Family | Usage Rules |
| :--- | :--- | :--- |
| **Headings, UI & Body** | `Inter` (Weights 400, 500, 600, 700, 800, 900) | High-legibility screen sans-serif matching `kyc-tiktok`, with `font-feature-settings: "tnum" 1, "cv05" 1, "cv08" 1` for crystal-clear numeric disambiguation on mobile and desktop. |
| **Prices, Mileage & Codes** | `JetBrains Mono` (Weights 400, 500, 600) | Mandatory `tabular-nums` for RM costs, mileage thresholds, production years, and OBD-II fault codes. |

### WCAG 2.1 High-Contrast Dark Brochure Rules
- **Page Canvas:** Smooth vertical brochure gradient (`linear-gradient(180deg, var(--bg-top) 0%, var(--bg-mid) 52%, var(--bg-deep) 100%)`).
- **Elevated Card Surfaces:** Solid dark surface `color-mix(in srgb, var(--bg-mid) 78%, #020617)` with crisp `1px solid rgba(255, 255, 255, 0.12)` border (never glassmorphism / `backdrop-filter: blur()`).
- **Text Contrast (`>= 7:1` target):**
  - Primary headings & CTAs: `#FFFFFF` on dark surfaces or on `--accent` buttons/badges.
  - Body text: `#E2E8F0` on dark surfaces.
  - Secondary captions, metadata & `ADVERTISEMENT` micro-labels: `#CBD5E1` on dark surfaces.
  - Inline links, kickers & highlights: `var(--accent-soft)` on dark surfaces.
- Never place dark slate/muted ink (`#475569`) on dark brochure backgrounds.

---

## 4. Strict Design & Content Bans

- **NO affiliate links or workshop referral links** anywhere in guides, checklists, or buttons.
- **NO glassmorphism** (ban `backdrop-filter: blur()` and frosted translucent overlays).
- **NO emoji bullets** (use clean white-on-`--accent` numbered badges `01`, `02`, `03`, monochrome inline SVG icons, or crisp typographic markers).
- **NO generic SaaS copy** and **NO robotic "workshop dossier" / "service bulletin" tone** — write like a knowledgeable, straight-talking Malaysian car enthusiast talking to other enthusiasts.

---

## 5. Adaptive PC & Mobile Layout Rules

1. **Sticky Responsive Header:** Clean desktop navigation (`hidden md:flex`) + touch-friendly mobile hamburger drawer (`md:hidden`) + live 7-theme selector (`#kyc-theme-select`) persisted in `localStorage`.
2. **Touch-Friendly Controls:** Minimum `44px` tap targets on mobile buttons, search inputs, filter dropdowns, theme selector, and PPI checklist rows.
3. **Adaptive Grids & Tables:**
   - Card grids adapt cleanly: `1 col` (`< 640px` mobile) → `2 col` (`sm/md` tablet) → `3 col` (`lg` desktop).
   - Data tables sit inside `overflow-x-auto` wrappers with readable minimum column widths so phones scroll the table smoothly without causing horizontal page overflow at `390px` width.
4. **Car Guide Quick-Jump Bar:** Sticky/scrollable section pill bar (`Variants`, `What Goes Wrong`, `Owner Consensus`, `Running Costs`, `Rivals`, `Checklist`, `PDF`) for fast thumb navigation on phones and instant jump access on PC.
5. **Zero Layout Shift (`CLS = 0`):** Explicit height/aspect-ratio reservations on ad slots (when enabled) and TikTok embed containers.

---

## 6. Page Anatomy & Mandatory Routes

1. **`/` (Homepage):** Enthusiast Hub Hero + live Fuse.js search bar (`Make`, `Model`, `Chassis Code`, `Year`) + quick-filter chips, conditional `homeLeaderboard` ad slot, Latest Car Guides grid, 3-pillar "Why Enthusiasts Built This Hub" strip (numbered `01`/`02`/`03` white-on-`--accent` badges), and `@my.auto.auction` TikTok Spotlight. *(Newsletter section omitted for now.)*
2. **`/directory` (Car Guide Directory):** Full Fuse.js searchable & filterable archive (`keys: ["make", "model", "chassisCode", "year", "topFaults", "tags"]`, `threshold: 0.35`, `includeScore: true`) reading `/search-index.json`, built from canonical `src/content/cars/*.json` fields (`make`, `model`, `chassisCode`, `year`, `slug`, `pdfUrl` required; always `"model"`, never `"commonModel"`).
3. **`/cars/<slug>` (Car Guide Page):** Quick-Spec & Verdict Strip, Quick-Jump Pill Bar, `01 Variant Breakdown`, `02 What Goes Wrong`, conditional `carInArticle` ad slot, `03 Owner & Mechanic Consensus`, `04 10-Year Running Costs (RM)`, `05 Period Rivals & Same-Price Alternatives`, `06 Pre-Purchase Inspection Checklist`, prominent `--accent` **`Download Full PDF Guide`** button, TikTok companion (`embed.js` for `/video/`, native scroll-snap gallery + `"View on TikTok"` for `/photo/`), and Zero-Liability Disclaimer.
4. **Mandatory Trust & AdSense-Ready Pages:**
   - **`/about`:** Written directly by a Malaysian car enthusiast for fellow Malaysian car enthusiasts — zero-affiliate pledge, honest local ownership focus, and transparent research approach.
   - **`/contact`:** Corrections, owner feedback, and general inquiries.
   - **`/privacy-policy`:** Cloudflare Web Analytics (cookie-free) + explicit Google AdSense & Meta Pixel cookie disclosures and opt-out links.
   - **`/disclaimer`:** Mandatory non-advisor and zero-liability notice.

---

## 7. Ad-Ready Layout (`src/config/ads.config.json`)

Fixed-height CLS=0 ad containers stay hidden by default (`"adsEnabled": false`) with zero empty gaps.

```json
{
  "adsEnabled": false,
  "provider": "none",
  "adsensePublisherId": "",
  "metaPixelId": "",
  "labelText": "ADVERTISEMENT",
  "slots": {
    "homeLeaderboard": {
      "enabled": false,
      "desktop": { "width": 728, "height": 90 },
      "mobile": { "width": 320, "height": 50 },
      "adsenseSlotId": ""
    },
    "carInArticle": {
      "enabled": false,
      "placement": "between-diagnostic-thresholds-and-consensus",
      "desktop": { "width": 728, "height": 90 },
      "mobile": { "width": 320, "height": 100 },
      "adsenseSlotId": ""
    },
    "carDesktopSidebar": {
      "enabled": false,
      "desktopOnly": true,
      "desktop": { "width": 300, "height": 250 },
      "adsenseSlotId": ""
    }
  }
}
```

When enabled, every visible slot renders a centered `11px` uppercase `ADVERTISEMENT` micro-label in `#CBD5E1` (high contrast on dark brochure canvas) and enforces a Cookie Consent Gate with a persistent footer `"Cookie Preferences"` trigger.

---

## 8. Frontend Security & Privacy Rules

1. **Astro Auto-Escaping & JSON-LD Escaping:** Never pass LLM-extracted/external strings into `set:html`. Escape `<` as `\u003c` inside `application/ld+json`.
2. **URL Protocol Allowlist:** Validate `pdfUrl`, `tiktokUrl`, `tiktokSlides`, and sponsor links against `https://` (or safe local `/assets/` paths without `..`, `//`, `\`, `%`, or control chars). Always use `rel="noopener noreferrer"` on external links (`rel="sponsored noopener noreferrer"` for direct banners).
3. **Cloudflare `public/_headers` (single-line, `< 2,000` chars):**
   ```text
   /*
     X-Content-Type-Options: nosniff
     Referrer-Policy: strict-origin-when-cross-origin
     X-Frame-Options: DENY
     Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
     Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://www.tiktok.com; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https:; media-src 'self' https:; connect-src 'self' https://cloudflareinsights.com; frame-src https://www.tiktok.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
   ```
   When enabling AdSense later, generate per-request CSP nonces via Cloudflare middleware rather than adding `'unsafe-inline'` to `script-src`.
