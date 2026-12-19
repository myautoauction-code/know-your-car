# Know Your Car — Website Design, Architecture & Operations Blueprint

> **Plain-English Overview:** This document is the single source of truth for building, styling, and operating **Know Your Car** — an independent, English-only used-car buyer's guide connected to `@my.auto.auction` on TikTok. Every page, color, layout rule, ad slot, and automation hook is designed for a solo creator to run at **RM 0 / $0 monthly infrastructure cost** without sacrificing speed, editorial credibility, accessibility, or security.

---

## 1. Brand Identity, Inspiration & Zero-Cost Tech Stack

- **Brand Name:** Know Your Car
- **Companion Social Channel:** `@my.auto.auction` (TikTok)
- **Editorial Inspiration:** Inspired by `redriven.com`, simplified for a solo Malaysian/ASEAN & global English-speaking creator — scannable workshop verdicts, real-world repair cost transparency, and zero fluff.
- **Language:** English-only.
- **Core Stack (RM 0 / $0 Monthly Hosting & Build):**
  - **Framework:** Astro (Static Site Generation / zero client JS by default)
  - **Styling:** Tailwind CSS (utility-first design tokens locked to the palette below)
  - **Client-Side Search:** Fuse.js (pre-built lightweight JSON search index compiled at build time)
  - **Hosting & CDN:** Cloudflare Pages (unlimited bandwidth on free tier)
  - **PDF Hosting:** Cloudflare R2 (10 GB free storage, zero egress fees) or GitHub Releases (`guides-archive` fallback)
  - **Analytics:** Cloudflare Web Analytics (cookie-free, privacy-first, $0)
  - **Email Capture:** Kit (up to 10,000 subscribers free) or Brevo (up to 300 emails/day free)

---

## 2. Aesthetic Direction & Typography

### Visual Direction: Modern Workshop Manual Meets Editorial Motoring Journal
Think clean diagnostic service bulletin paired with an independent motoring magazine: crisp hairline borders, tabular financial and mechanical numbers, high-contrast ink on cool workshop paper, and restrained crimson accents.

### Font Stack
| Role | Font Family | Usage Rules |
| :--- | :--- | :--- |
| **Headings & Chassis Codes** | `Barlow Condensed` (Weights 600, 700, 800) | Page titles, vehicle model names, chassis codes (e.g., `W212`, `FD2`, `GK5`), section headers, verdict badges. |
| **Body & Long-Form Prose** | `Plus Jakarta Sans` (Weights 400, 500, 600, 700) | Editorial copy, fault descriptions, mechanic consensus summaries, navigation, trust pages. |
| **Numbers, Costs & OBD Codes** | `JetBrains Mono` (Weights 400, 500, 600) | **Mandatory `font-variant-numeric: tabular-nums`**. Used for RM running costs, mileage intervals, OBD-II fault codes (`P0420`, `P0700`), production years, and ratings. |

### Color Palette & Design Tokens
| Token Name | Hex | Role |
| :--- | :--- | :--- |
| **Dark Slate** | `#161E29` | Primary ink on light surfaces; dark header/footer/verdict strip backgrounds. |
| **Deep Crimson** | `#991B1B` | Primary accessible red for text links on light surfaces and primary CTA buttons. |
| **Accent Crimson** | `#DC2626` | Borders, active tab underlines, large display accents, and white-on-red badges only. |
| **Cool Workshop Paper** | `#F4F6F8` | Primary page canvas background. |
| **Card White** | `#FFFFFF` | Elevated content cards, spec tables, PPI checklist boxes. |
| **Hairline Slate** | `#E2E8F0` | 1px card borders, table dividers, and primary light text on `#161E29` dark surfaces. |
| **Muted Slate** | `#475569` | Secondary captions, metadata, and centered `ADVERTISEMENT` micro-labels on light backgrounds. |

---

## 3. Mandatory WCAG 2.1 Contrast Rules

Every color pairing in Know Your Car **must** pass WCAG 2.1 AA contrast ratios (4.5:1 for normal text, 3.0:1 for large text/UI components). Do not deviate from these verified pairings:

1. **Primary Ink & Dark Surfaces:**
   - `#161E29` text on `#FFFFFF` (**16.78:1** — Pass AAA)
   - `#161E29` text on `#F4F6F8` (**15.48:1** — Pass AAA)
   - `#FFFFFF` text on `#161E29` (**16.78:1** — Pass AAA)
2. **Accessible Red Links & Primary CTAs (`#991B1B`):**
   - Use `#991B1B` for all normal-sized red text and inline links on `#FFFFFF` (**8.31:1** — Pass AAA) and `#F4F6F8` (**7.67:1** — Pass AAA).
   - Use `#991B1B` as the background for white-text primary CTA buttons such as **"Download Full PDF Guide"** (`#FFFFFF` on `#991B1B` = **8.31:1** — Pass AAA).
3. **Restricted Accent Crimson (`#DC2626`) Rules:**
   - Reserve `#DC2626` **strictly** for 1px–3px borders, large display accents (>= 18pt bold or >= 24pt), and compact white-on-red status badges (`#FFFFFF` on `#DC2626` = **4.83:1** — Pass AA).
   - **NEVER** use `#DC2626` text on `#F4F6F8` (**4.46:1 — FAIL**).
   - **NEVER** use `#DC2626` text on `#E2E8F0` (**3.92:1 — FAIL**).
   - **NEVER** use `#DC2626` text on `#161E29` (**3.47:1 — FAIL**).
   - **NEVER** use `#F4F6F8` text on `#DC2626` (**4.46:1 — FAIL**).
4. **Muted Slate (`#475569`) Rules:**
   - Safe for secondary captions, metadata, and `ADVERTISEMENT` micro-labels on `#FFFFFF` (**7.58:1** — Pass AAA) and `#F4F6F8` (**6.99:1** — Pass AA).
   - **NEVER** use `#475569` text on `#161E29` (**2.21:1 — FAIL**).
   - On dark `#161E29` surfaces, always use `#E2E8F0` (**13.61:1** — Pass AAA) or `#FFFFFF` (**16.78:1**) for secondary/muted labels.

---

## 4. Strict Design & Content Bans

To preserve editorial independence and keep the UI razor-sharp, the following are **strictly banned**:

- **NO affiliate links or workshop referral links** in any guide, checklist, or button (no "Get a quote", no sponsored mechanic directories, no referral URLs to parts stores or dealers). Paid display ads are strictly isolated to the labeled `ADVERTISEMENT` slots defined in `src/config/ads.config.json`.
- **NO purple or neon gradients** anywhere in backgrounds, buttons, badges, or illustrations.
- **NO glassmorphism** (ban `backdrop-filter: blur()` and frosted translucent overlays).
- **NO emoji bullets** in UI components, checklists, or prose (use clean monochrome inline SVG icons or crisp typographic markers like `01`, `—`, or square bullets).
- **NO generic SaaS copy** (ban phrases like "Supercharge your car buying", "Seamless experience", "All-in-one platform", or "Trusted by thousands"). Write like a pragmatic mechanic and consumer advocate.

---

## 5. Page Anatomy & Mandatory Site Routes

### 5.1 Homepage (`/`)
Structured top-to-bottom for instant utility and zero layout shift:
1. **Top Navigation Bar (`#161E29`):** Know Your Car inline SVG wordmark/shield, links to `Directory`, `About`, `Contact`, and `@my.auto.auction` TikTok link.
2. **Hero & Instant Fuse.js Search Bar:** Clear editorial headline, live search input filtering by Make, Model, Chassis Code (e.g., `W212`, `Vios NCP93`), or Year, plus quick-filter chips (e.g., `Under RM 30k`, `Family MPV`, `Euro Executive`, `Reliable Daily`).
3. **Leaderboard Ad Slot (Conditional):** Fixed-height CLS=0 container (`728x90` desktop / `320x50` mobile) controlled by `ads.config.json`. Hidden cleanly with zero empty gap when `adsEnabled: false`.
4. **Latest Car Guides Grid:** 3-column desktop / 1-column mobile cards (`#FFFFFF` on `#F4F6F8` with `1px solid #E2E8F0`) displaying chassis code badge, make/model/years, high-mileage verdict tag, and estimated 10-year RM running cost summary.
5. **Editorial Methodology Strip (`#161E29`):** Explains how guides are researched (real owner forums, independent mechanic consensus, mileage thresholds, and zero dealer/workshop bias) using `#FFFFFF` and `#E2E8F0` text.
6. **TikTok Spotlight (`@my.auto.auction`):** Latest companion car-buying clips/carousels with fixed aspect-ratio containers.
7. **Email Capture Band:** Single-field newsletter signup powered by Kit or Brevo ("Get notified when a new deep-dive PDF buyer's guide drops").
8. **Footer (`#161E29`):** Links to Directory, About, Contact, Privacy Policy, Zero-Liability Disclaimer, and mandatory non-advisor notice.

### 5.2 Car Guide Page (`/cars/<slug>`)
Inspired by `redriven.com`'s high-utility layout, structured into 10 clear workshop sections (paired with a desktop `300x250` sticky sidebar ad slot when enabled):
1. **Quick-Spec & Verdict Strip:** Dark Slate (`#161E29`) hero strip showing Make, Model, Chassis Code, Production Years, Target Mileage Benchmark, Overall Buy/Inspect/Avoid Verdict, and key specs in `JetBrains Mono` (`tabular-nums`).
2. **Variant Breakdown:** Clear comparison table of engines, transmissions, trims, and which exact variant/year to hunt for vs. avoid.
3. **What Goes Wrong / Diagnostic Thresholds:** Mileage-indexed mechanical/electrical failure points, symptom descriptions, OBD-II fault codes (`JetBrains Mono`), and estimated Malaysian workshop repair ranges in RM.
4. **In-Article Ad Slot (Conditional):** Fixed-height CLS=0 banner placed cleanly **between** *What Goes Wrong / Diagnostic Thresholds* and *Owner & Mechanic Consensus*.
5. **Owner & Mechanic Consensus:** Distilled collective wisdom across independent workshops, owner clubs, and long-term high-mileage drivers.
6. **10-Year Ownership & RM Running Costs:** Structured `tabular-nums` breakdown covering road tax, routine servicing, wear-and-tear reserves, fuel economy, and major scheduled items.
7. **Period Rivals & Same-Price Used Alternatives:** Unbiased cross-shop comparisons against period competitors and smarter same-budget used cars.
8. **Pre-Purchase Inspection (PPI) Checklist:** Interactive or printable step-by-step yard/workshop checklist with clean SVG checkboxes (zero emojis).
9. **Download Full PDF CTA (`#991B1B`):** Prominent `#991B1B` button with `#FFFFFF` text linking directly to the full printable A4 PDF hosted on Cloudflare R2 (or GitHub Releases), plus file size and publication date.
10. **TikTok Companion Embed + Mandatory Zero-Liability Disclaimer:** Companion `@my.auto.auction` TikTok video/carousel section followed by the full Zero-Liability Disclaimer box.

### 5.3 Directory & Search Page (`/directory`)
- Powered by **Fuse.js** reading a static `/search-index.json` generated at Astro build time from `src/content/cars/*.json`.
- **Canonical Car Guide JSON Fields (`src/content/cars/<slug>.json`):**
  - Required by `publish-car-guide.yml` & Astro schema: `"make"`, `"model"`, `"chassisCode"`, `"year"`, `"slug"`, `"pdfUrl"`
  - Recommended search/display fields: `"topFaults"`, `"tags"`, `"verdict"`, `"tenYearCostRm"`, `"tiktokUrl"`, `"tiktokSlides"`
  - *Note:* Always use `"model"` (never `"commonModel"`) so `scripts/extract-car-guide.mjs`, `publish-car-guide.yml`, Astro collections, and Fuse.js stay 100% aligned.
- **Fuse.js Configuration:**
  - `keys`: `["make", "model", "chassisCode", "year", "topFaults", "tags"]` (e.g., searching `W212` or `timing chain` surfaces relevant guides immediately)
  - `threshold: 0.35`
  - `includeScore: true`
- Includes filter controls for Make, Body Style / Segment, Budget Tier, and Sort Order (Newest, Alphabetical, Lowest 10-Year Cost).

### 5.4 Required AdSense-Compliance & Trust Pages
All four trust pages are mandatory before applying for Google AdSense or Meta Pixel activation:
1. **`/about` (About):** Who runs Know Your Car, editorial independence pledge (no dealer-sponsored reviews, no workshop kickbacks, and strict separation between editorial verdicts and labeled ad slots), and research methodology.
2. **`/contact` (Contact):** Clear contact email/form for factual corrections, right-of-reply from mechanics/owners, and press/direct sponsorship inquiries.
3. **`/privacy-policy` (Privacy Policy):** Plain-English disclosure covering Cloudflare Web Analytics (cookie-free), email subscription handling (Kit/Brevo), and explicit sections for **Google AdSense** (DoubleClick/DART and personalized/non-personalized ad cookies) and **Meta Pixel** cookies, plus user opt-out instructions.
4. **`/disclaimer` (Zero-Liability Disclaimer):** Explicit non-advisor statement clarifying that guides, RM cost estimates, and inspection checklists are educational/informational only, not mechanical certification, legal, or financial advice, and that buyers must engage a qualified independent technician before purchasing any vehicle.

---

## 6. Ad-Ready Layout & `src/config/ads.config.json`

Ad slots are pre-engineered into the Astro layout with **zero Cumulative Layout Shift (`CLS = 0`)** via fixed minimum heights and explicit aspect containers. By default, **`adsEnabled` is `false`**, which prevents any ad scripts from loading and collapses ad containers cleanly until you flip the switch.

### Exact Schema: `src/config/ads.config.json`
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
      "desktop": {
        "width": 728,
        "height": 90
      },
      "mobile": {
        "width": 320,
        "height": 50
      },
      "adsenseSlotId": ""
    },
    "carInArticle": {
      "enabled": false,
      "placement": "between-diagnostic-thresholds-and-consensus",
      "desktop": {
        "width": 728,
        "height": 90
      },
      "mobile": {
        "width": 320,
        "height": 100
      },
      "adsenseSlotId": ""
    },
    "carDesktopSidebar": {
      "enabled": false,
      "desktopOnly": true,
      "desktop": {
        "width": 300,
        "height": 250
      },
      "adsenseSlotId": ""
    }
  }
}
```

### Ad Container Implementation Rules
- **`provider` Enum:** `"none" | "adsense" | "direct"`.
- **Micro-Label:** Every visible ad container must render a centered `11px` uppercase label reading `ADVERTISEMENT` in `#475569` (on `#F4F6F8` or `#FFFFFF` surfaces) directly above the fixed-height slot box.
- **CLS = 0 Enforcement:** Reserve the exact pixel height (`min-h-[90px]` / `min-h-[50px]` / `min-h-[100px]` / `min-h-[250px]`) on the outer slot wrapper whenever `adsEnabled === true` and the slot is enabled.
- **Direct Sponsors:** When `provider === "direct"`, banner links must include `rel="sponsored noopener noreferrer"`.

---

## 7. TikTok Embeds, Analytics & Email Capture

### 7.1 TikTok Integration (`@my.auto.auction`)
TikTok supports two post formats with different embed behavior:
1. **Standard `/video/` Posts:** Load TikTok's official `https://www.tiktok.com/embed.js` **only on pages containing a `/video/` URL**, inside a fixed aspect-ratio (`9:16` max-width container with explicit `min-height`) to guarantee `CLS = 0`.
2. **Photo Mode `/photo/` Carousels:** TikTok's `embed.js` frequently fails or renders poorly for `/photo/` carousels, and third-party scraping APIs impose view caps or rate limits. Therefore:
   - Store local/R2-hosted slide thumbnails (or extracted cover frames) in the car guide JSON.
   - Render a **native swipeable Photo Mode gallery fallback** (pure CSS scroll-snap + lightweight keyboard/button controls, zero third-party view caps) paired with a prominent **"View on TikTok"** external button (`target="_blank" rel="noopener noreferrer"`).

### 7.2 Analytics
- **Cloudflare Web Analytics:** Enabled via Cloudflare Pages or lightweight beacon script. Completely cookie-free, GDPR/PDPA-friendly without requiring a consent banner on its own, and $0 forever.

### 7.3 Email Capture
- **Recommended Free Providers:**
  - **Kit (formerly ConvertKit):** Free plan supports up to **10,000 subscribers** with embedded forms or simple HTML POST endpoints.
  - **Brevo:** Free plan supports **unlimited contacts** and up to **300 emails/day**.
- Use a plain HTML form or privacy-respecting server-free POST action styled with Know Your Car tokens (`#161E29` input border, `#991B1B` submit button with `#FFFFFF` text).

---

## 8. Frontend Security & Privacy Rules

1. **Astro Auto-Escaping & JSON-LD Escaping (Ban Unvalidated `set:html`):**
   - Render all car guide JSON fields (`make`, `model`, `faults`, `consensus`, `checklist`) via standard Astro JSX expressions `{field}` so Astro automatically escapes HTML entities.
   - **Never** pass LLM-extracted or external strings into `set:html`. If formatted prose is ever required, parse strict structured arrays/objects instead of raw HTML.
   - Whenever serializing guide data or Schema.org JSON-LD into `<script type="application/ld+json">`, escape `<` as `\u003c` (for example, `JSON.stringify(obj).replace(/</g, '\\u003c')`) to block `</script>` breakout.
2. **URL Protocol Allowlist & External Link Hygiene:**
   - **URL Protocol Allowlist:** Validate all dynamic URLs (`pdfUrl`, `tiktokUrl`, `tiktokSlides`, and `directSponsors[].targetUrl` / `imageUrl`) against `https://` (or safe local `/assets/` paths without `..`, `//`, `\`, or `%2e%2e`) before rendering in `<a href>` or `<img src>`. Never pass unvalidated URLs into `href` or `src` (prevents `javascript:` and `data:` stored XSS).
   - All external links (`target="_blank"`) must include `rel="noopener noreferrer"`.
   - Any direct banner sponsorship links (`provider: "direct"`) must include `rel="sponsored noopener noreferrer"`.
3. **Content Security Policy (CSP) & Cloudflare Pages `public/_headers`:**
   - Configure `public/_headers` on Cloudflare Pages with the baseline below. Keep every header value on a **single unwrapped line under Cloudflare's 2,000-character per-line `_headers` limit**:
     ```text
     /*
       X-Content-Type-Options: nosniff
       Referrer-Policy: strict-origin-when-cross-origin
       X-Frame-Options: DENY
       Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
       Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://www.tiktok.com; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https:; media-src 'self' https:; connect-src 'self' https://cloudflareinsights.com; frame-src https://www.tiktok.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
     ```
   - **AdSense / Meta Pixel Nonce & Middleware Note:** Keep AdSense and Meta Pixel domains out of the CSP until `adsEnabled: true`. When AdSense is enabled, generate a per-request CSP nonce via Cloudflare Pages Functions middleware (`functions/_middleware.ts`) rather than relaxing `script-src` with `'unsafe-inline'`, and allow only the required AdSense/Meta Pixel origins after visitor consent.
4. **Cookie Consent Gate & Revocation (`adsEnabled: true`):**
   - When `adsEnabled` is `false` (default), **zero** advertising or tracking cookies are set, and no intrusive cookie banner is needed.
   - The moment `adsEnabled` is set to `true` (activating Google AdSense or Meta Pixel), the layout must enforce a **Cookie Consent Gate** that blocks AdSense personalized-ad scripts and Meta Pixel initialization until the visitor chooses Accept or Reject/Essential Only, with preferences persisted in `localStorage` and linked to `/privacy-policy`.
   - Render a persistent footer **"Cookie Preferences"** link/button whenever `adsEnabled: true` so visitors can reopen the consent dialog and withdraw or change consent at any time.

---

## 9. Solo-Creator Publishing Workflow (Plain-English Overview)

1. You export a finished Know Your Car PDF and drop it into your designated **Google Drive** watch folder.
2. **`google-drive-watcher.gs`** (running automatically every 15 minutes inside Google Apps Script) detects the new PDF, validates it is under 50 MB, and sends a secure `repository_dispatch` trigger to GitHub.
3. **`publish-car-guide.yml`** (GitHub Actions) downloads the PDF using read-only Google Drive credentials, sends it to Gemini (`gemini-3.5-flash-lite` default) to extract structured JSON matching Know Your Car's schema, validates the JSON, uploads the PDF to Cloudflare R2 (or GitHub Releases), and commits `src/content/cars/<slug>.json`.
4. **Cloudflare Pages** detects the new commit on `main`, rebuilds the static Astro site + Fuse.js index in ~30 seconds, and publishes your new car guide page and downloadable PDF live at zero cost.
