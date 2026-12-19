# Know Your Car — Website Design, Architecture & Operations Blueprint

> **Plain-English Overview:** This document is the single source of truth for building, styling, and operating **Know Your Car** — an independent, English-only **Malaysian Car Enthusiast Information Hub** connected to `@my.auto.auction` on TikTok. Every page is permanently locked to the **`kyc-tiktok` Slate Emerald** dark luxury brochure theme, uses the **exact verbatim `MY.Auto.Auction` (`MAA`) inline vector SVG logo** with zero deviation, adapts cleanly for **PC and mobile**, and runs at **RM 0 / $0 per month**.

---

## 1. Brand Identity, Positioning & Zero-Cost Tech Stack

- **Brand Name:** Know Your Car
- **Companion Social Channel:** `@my.auto.auction` (TikTok)
- **Positioning:** A **car enthusiast information hub** built *by* a Malaysian car enthusiast *for* fellow Malaysian car enthusiasts — straight-talking, research-backed used-car buyer's guides, real Mudah.my / Carlist.my market context, ownership realities, and zero fluff. (Never framed as a "workshop dossier" or "service bulletin".)
- **Language:** English-only.
- **Core Stack (RM 0 / $0 Monthly Hosting & Build):**
  - **Framework:** Astro (Static Site Generation / fast zero-bloat pages)
  - **Styling:** Tailwind CSS v4 + locked `kyc-tiktok` Slate Emerald CSS custom properties
  - **Client-Side Search:** Fuse.js v7 (pre-built lightweight `/search-index.json` compiled at build time)
  - **Hosting & CDN:** Cloudflare Workers with Static Assets / Pages (free tier)
  - **PDF Hosting:** GitHub Releases (`guides-archive`, 100% card-free) or Cloudflare R2 (10 GB free, card on file)
  - **Analytics:** Cloudflare Web Analytics (cookie-free, $0)
  - **Newsletter:** Omitted for now (can be added later via Kit or Brevo)

---

## 2. Official `MY.Auto.Auction` (`MAA`) Inline Vector SVG Logo (Zero Deviation)

This logo is our brand mark and **must never be altered or redrawn**. On the website, it is served as a crisp high-resolution **transparent PNG** (`public/images/maa-shield-logo.png`, `664×840` RGBA, exact `332:420` aspect ratio) rendered directly from the verbatim official `maa_shield.svg` below with `Montserrat:wght@900` loaded so every browser and mobile device displays the identical mark with zero font-fallback deviation:

```html
<svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="34 10 332 420" fill="none" aria-label="MY.Auto.Auction MAA Shield Logo">
  <defs>
    <linearGradient id="maaShieldFill" x1="200" y1="20" x2="200" y2="418" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#090F1E"/>
    </linearGradient>
    <linearGradient id="maaShieldStroke" x1="50" y1="20" x2="350" y2="410" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="50%" stop-color="#94A3B8"/>
      <stop offset="100%" stop-color="#E2E8F0"/>
    </linearGradient>
  </defs>
  <!-- Outer Shield Contour -->
  <path d="M200 22 L348 74 V212 C348 312 284 378 200 416 C116 378 52 312 52 212 V74 L200 22 Z" fill="url(#maaShieldFill)" stroke="url(#maaShieldStroke)" stroke-width="14" stroke-linejoin="round"/>
  <!-- Inner Trim Shield -->
  <path d="M200 44 L326 88 V210 C326 296 271 354 200 388 C129 354 74 296 74 210 V88 L200 44 Z" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="4" stroke-linejoin="round"/>
  <!-- Top Automotive Chevron Crest -->
  <path d="M138 118 L200 84 L262 118 L244 134 L200 109 L156 134 Z" fill="#F8FAFC"/>
  <!-- Bold MAA Monogram -->
  <text x="200" y="252" text-anchor="middle" font-family="Montserrat, Arial Black, sans-serif" font-weight="900" font-size="96" letter-spacing="-2" fill="#FFFFFF">MAA</text>
  <!-- Lower Accent Bar -->
  <rect x="128" y="286" width="144" height="10" rx="5" fill="#F8FAFC" opacity="0.9"/>
  <path d="M168 326 L200 344 L232 326" stroke="#CBD5E1" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

- **Companion Brand Lockup:** **`Know Your Car`** with subtitle **`MY.Auto.Auction • Car Enthusiast Hub`**.

---

## 3. Locked Theme: `kyc-tiktok` Slate Emerald (Always On)

Always use the **`Slate Emerald`** palette from `kyc-tiktok` / `auction-tiktok` across the entire website. Do **not** include a theme switcher dropdown.

| CSS Variable | Locked Value | Role |
| :--- | :--- | :--- |
| `--accent` | `#059669` | Primary buttons, numbered `01`–`06` badges, active borders, highlight bars |
| `--accent-hover` | `#047857` | Button hover state |
| `--accent-soft` | `#6ee7b7` | Inline links, eyebrow kickers, accent labels on dark surfaces |
| `--accent-rgb` | `5, 150, 105` | Subtle radial hero glow and card hover borders |
| `--bg-top` | `#182232` | Top brochure backdrop gradient stop |
| `--bg-mid` | `#273549` | Mid brochure backdrop gradient stop & card surface base |
| `--bg-deep` | `#0e1522` | Deep header/footer/input backdrop gradient stop |

### Typography Stack
| Role | Font Family | Usage Rules |
| :--- | :--- | :--- |
| **Headings, UI & Body** | `Inter` (Weights 400, 500, 600, 700, 800, 900) | Primary site typeface matching `kyc-tiktok`, with `font-feature-settings: "tnum" 1, "cv05" 1, "cv08" 1`. |
| **Logo Monogram Only** | `Montserrat` (Weight 900) | Baked directly into `public/images/maa-shield-logo.png` from `maa_shield.svg` so the `MAA` mark renders identically everywhere without needing an extra runtime font download. |
| **Prices, Mileage & Codes** | `JetBrains Mono` (Weights 400, 500, 600) | Mandatory `tabular-nums` for RM costs, mileage thresholds, production years, and OBD-II fault codes. |

### WCAG 2.1 High-Contrast Dark Brochure Rules
- **Page Canvas:** Smooth vertical brochure gradient (`linear-gradient(180deg, var(--bg-top) 0%, var(--bg-mid) 52%, var(--bg-deep) 100%)`).
- **Elevated Card Surfaces:** Solid dark surface `color-mix(in srgb, var(--bg-mid) 78%, #020617)` with crisp `1px solid rgba(255, 255, 255, 0.12)` border (never glassmorphism / `backdrop-filter: blur()`).
- **Text Contrast (`>= 7:1` target):**
  - Primary headings & CTA text: `#FFFFFF` on dark surfaces or `#059669` buttons/badges.
  - Body text: `#E2E8F0` on dark surfaces.
  - Secondary captions, metadata & `ADVERTISEMENT` micro-labels: `#CBD5E1` on dark surfaces.
  - Inline links, kickers & highlights: `#6ee7b7` (`var(--accent-soft)`) on dark surfaces.

---

## 4. Strict Design & Content Bans

- **NO affiliate links or workshop referral links** anywhere in guides, checklists, or buttons.
- **NO glassmorphism** (ban `backdrop-filter: blur()` and frosted translucent overlays).
- **NO emoji bullets** (use clean white-on-emerald numbered badges `01`, `02`, `03`, monochrome inline SVG icons, or crisp typographic markers).
- **NO generic SaaS copy** and **NO robotic "workshop dossier" / "service bulletin" tone** — write like a knowledgeable, straight-talking Malaysian car enthusiast talking to other enthusiasts.
- **NO theme deviations** — always stay on **Slate Emerald** with the **exact verbatim `MAA` SVG logo**.

---

## 5. Adaptive PC & Mobile Layout Rules

1. **Sticky Responsive Header:** Clean desktop navigation (`hidden md:flex`) + touch-friendly mobile hamburger drawer (`md:hidden`) powered by external `/scripts/site-ui.js`.
2. **Touch-Friendly Controls:** Minimum `44px` tap targets on mobile buttons, search inputs, filter dropdowns, and PPI checklist rows.
3. **Adaptive Grids & Tables:**
   - Card grids adapt cleanly: `1 col` (`< 640px` mobile) → `2 col` (`sm/md` tablet) → `3 col` (`lg` desktop).
   - Data tables sit inside `overflow-x-auto` wrappers so phones scroll tables smoothly without horizontal page overflow at `390px` width.
4. **Car Guide Quick-Jump Bar:** Horizontally scrollable section pill bar (`Variants`, `What Goes Wrong`, `Owner Consensus`, `Running Costs`, `Rivals`, `Checklist`, `PDF Guide`) for fast thumb navigation on phones and instant jump access on PC.
5. **Zero Layout Shift (`CLS = 0`):** Explicit height/aspect-ratio reservations on ad slots (when enabled) and TikTok embed containers.

---

## 6. Page Anatomy & Mandatory Routes

1. **`/` (Homepage):** Enthusiast Hub Hero + live Fuse.js search bar (`Make`, `Model`, `Chassis Code`, `Year`) + quick-filter chips, conditional `homeLeaderboard` ad slot, Latest Car Guides grid, 3-pillar "Why This Hub Exists" strip, and `@my.auto.auction` TikTok Spotlight. *(Newsletter omitted for now.)*
2. **`/directory` (All Car Guides):** Full Fuse.js searchable & filterable archive (`keys: ["make", "model", "chassisCode", "year", "topFaults", "tags"]`, `threshold: 0.35`, `includeScore: true`) reading `/search-index.json`, built from canonical `src/content/cars/*.json` fields (`make`, `model`, `chassisCode`, `year`, `slug`, `pdfUrl` required; always `"model"`, never `"commonModel"`).
3. **`/cars/<slug>` (Car Guide Page):** Quick-Spec & Verdict Strip, Quick-Jump Pill Bar, `01 Variant Breakdown`, `02 What Goes Wrong`, conditional `carInArticle` ad slot, `03 Owner & Mechanic Consensus`, `04 10-Year Running Costs (RM)`, `05 Period Rivals & Same-Price Alternatives`, `06 Pre-Purchase Checks`, prominent `#059669` **`Download Full PDF Guide`** button, TikTok companion (`embed.js` for `/video/`, native scroll-snap gallery + `"View on TikTok"` for `/photo/`), and Zero-Liability Disclaimer.
4. **Mandatory Trust & AdSense-Ready Pages:** `/about` (Malaysian enthusiast voice), `/contact`, `/privacy-policy`, and `/disclaimer`.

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

When enabled, every visible slot renders a centered `11px` uppercase `ADVERTISEMENT` micro-label in `#CBD5E1` and enforces a Cookie Consent Gate with a persistent footer `"Cookie Preferences"` trigger.

---

## 8. Frontend Security & Privacy Rules

1. **Astro Auto-Escaping & JSON-LD Escaping:** Never pass LLM-extracted/external strings into `set:html`. Escape `<` as `\u003c` inside `application/ld+json`.
2. **External `'self'` UI Scripts Only (No Inline Executable Scripts):** Put shared DOM scripts (mobile menu toggle, cookie consent banner) in external files under `public/scripts/` (e.g., `/scripts/site-ui.js`) so Astro never inlines them and strict `Content-Security-Policy: script-src 'self'` allows them to run cleanly on Cloudflare.
3. **URL Protocol Allowlist:** Validate `pdfUrl`, `tiktokUrl`, `tiktokSlides`, and sponsor links against `https://` (or safe local `/assets/` paths without `..`, `//`, `\`, `%`, or control chars). Always use `rel="noopener noreferrer"` on external links (`rel="sponsored noopener noreferrer"` for direct banners).
4. **Cloudflare `public/_headers` (single-line, `< 2,000` chars):**
   ```text
   /*
     X-Content-Type-Options: nosniff
     Referrer-Policy: strict-origin-when-cross-origin
     X-Frame-Options: DENY
     Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
     Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://www.tiktok.com; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https:; media-src 'self' https:; connect-src 'self' https://cloudflareinsights.com; frame-src https://www.tiktok.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
   ```
   When enabling AdSense later, generate per-request CSP nonces via Cloudflare middleware rather than adding `'unsafe-inline'` to `script-src`.
