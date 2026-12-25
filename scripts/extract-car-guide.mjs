/**
 * Know Your Car — Automated Gemini PDF Guide Extractor
 *
 * Reads a Know Your Car PDF (up to 50 MB / 1,000 pages) using the current
 * @google/genai Interactions API (default: gemini-3.5-flash-lite) and writes
 * a structured, sanitized JSON guide to src/content/cars/<SLUG>.json.
 */

import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

const ALLOWED_TIKTOK_HOSTS = new Set([
  "tiktok.com",
  "www.tiktok.com",
  "vm.tiktok.com",
  "vt.tiktok.com",
]);

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function stripScriptTags(value) {
  if (typeof value === "string") {
    return value.replace(/<\/?script/gi, "");
  }
  if (Array.isArray(value)) {
    return value.map(stripScriptTags);
  }
  if (value && typeof value === "object") {
    const cleaned = {};
    for (const [k, v] of Object.entries(value)) {
      cleaned[k] = stripScriptTags(v);
    }
    return cleaned;
  }
  return value;
}

function sanitizeOptionalTikTokUrl(raw) {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  try {
    const u = new URL(raw.trim());
    if (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      ALLOWED_TIKTOK_HOSTS.has(u.hostname.toLowerCase())
    ) {
      return u.toString();
    }
  } catch {
    // Drop malformed URLs safely
  }
  return undefined;
}

function sanitizeOptionalSlides(rawSlides) {
  if (!Array.isArray(rawSlides)) return undefined;
  const safe = [];
  for (const item of rawSlides) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) continue;
    if (trimmed.startsWith("/assets/")) {
      if (
        trimmed.length > "/assets/".length &&
        !trimmed.includes("..") &&
        !trimmed.includes("//") &&
        !trimmed.includes("\\") &&
        !trimmed.includes("%")
      ) {
        safe.push(trimmed);
      }
      continue;
    }
    try {
      const u = new URL(trimmed);
      if (u.protocol === "https:" && !u.username && !u.password) {
        safe.push(u.toString());
      }
    } catch {
      // Ignore invalid slide entries
    }
  }
  return safe.length > 0 ? safe : undefined;
}

const carGuideJsonSchema = {
  type: "object",
  properties: {
    publicationType: {
      type: "string",
      enum: ["single-car", "comparison", "auction-list"],
      description:
        "Classify as 'auction-list' if the PDF is a repossessed vehicle auction list, weekly auction research dossier, or bank/auction-house lot catalogue (e.g., listing multiple upcoming auction lots with reserve prices, auction dates, Malaysian auction houses like Ng Chan Mau / G-Mart / Pickles / Bank Repo, or titled 'Auction This Week' / 'Malaysia Repo Auction Research Dossier'). Classify as 'comparison' if the PDF is a multi-car roundup, Top 5 / Top 10 / Best Cars list, or head-to-head shootout comparing 2 or more distinct models as its primary subject. Classify as 'single-car' if it focuses on one specific car model/chassis (even if it includes a short rivals section or covers multiple trims of the same model).",
    },
    comparisonTitle: {
      type: "string",
      description:
        "For 'comparison' or 'auction-list' PDFs only: a clean editorial title (e.g. 'Top 5 High-HP Cars Under RM 50,000' or 'Malaysia Repo Auction List — 25 Dec 2026'). Leave empty string for 'single-car' guides.",
    },
    featuredCars: {
      type: "array",
      items: { type: "string" },
      description:
        "For 'comparison' or 'auction-list' PDFs only: list of the distinct/key car models featured or compared in the PDF. Empty array for 'single-car' guides.",
    },
    auctionDate: {
      type: "string",
      description:
        "For 'auction-list' PDFs only: ISO date YYYY-MM-DD of the auction week or dossier publication date (used for newest-on-top sorting). Leave empty string otherwise.",
    },
    auctionHouses: {
      type: "array",
      items: { type: "string" },
      description:
        "For 'auction-list' PDFs only: list of Malaysian auction houses or banks covered (e.g. ['Ng Chan Mau', 'G-Mart']). Empty array otherwise.",
    },
    make: { type: "string", description: "Manufacturer name, e.g. Mercedes-Benz" },
    model: { type: "string", description: "Common model name, e.g. E250 CGI" },
    chassisCode: {
      type: "string",
      description: "Industry or chassis code, e.g. W212, FD2, NCP93, GK5",
    },
    year: { type: "string", description: "Model year or production span, e.g. 2012 or 2009-2016" },
    segment: {
      type: "string",
      description: "Body style / segment, e.g. Euro Executive Sedan, Compact Hatchback, Family MPV",
    },
    verdict: {
      type: "string",
      enum: ["BUY", "INSPECT", "AVOID"],
      description: "Overall used-buyer verdict",
    },
    verdictSummary: {
      type: "string",
      description: "2-3 sentence blunt mechanic/buyer verdict without fluff",
    },
    targetMileageKm: {
      type: "string",
      description: "Benchmark mileage audited in the guide, e.g. 150,000 km+",
    },
    marketPriceRangeRm: {
      type: "string",
      description: "Estimated Malaysian used market price range in RM, e.g. RM 32,000 - RM 48,000",
    },
    tenYearCostRm: {
      type: "string",
      description: "Estimated 10-year or annual ownership cost figure in RM",
    },
    summary: {
      type: "string",
      description: "Concise 2-sentence overview of what the car is and who should buy it",
    },
    topFaults: {
      type: "array",
      items: { type: "string" },
      description: "3 to 6 headline mechanical or electrical weak points",
    },
    tags: {
      type: "array",
      items: { type: "string" },
      description: "Search keywords (budget tier, fuel type, engine code, drivetrain)",
    },
    variants: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          engine: { type: "string" },
          transmission: { type: "string" },
          years: { type: "string" },
          recommendation: { type: "string", enum: ["RECOMMENDED", "ACCEPTABLE", "AVOID"] },
          notes: { type: "string" },
        },
        required: ["name", "engine", "transmission", "years", "recommendation", "notes"],
      },
    },
    diagnosticThresholds: {
      type: "array",
      items: {
        type: "object",
        properties: {
          mileageKm: { type: "string" },
          system: { type: "string" },
          fault: { type: "string" },
          obdCodes: { type: "string" },
          symptoms: { type: "string" },
          repairCostRm: { type: "string" },
          severity: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] },
        },
        required: ["mileageKm", "system", "fault", "obdCodes", "symptoms", "repairCostRm", "severity"],
      },
    },
    ownerConsensus: {
      type: "object",
      properties: {
        summary: { type: "string" },
        strengths: { type: "array", items: { type: "string" } },
        weaknesses: { type: "array", items: { type: "string" } },
        mechanicQuote: { type: "string" },
      },
      required: ["summary", "strengths", "weaknesses", "mechanicQuote"],
    },
    ownershipCosts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          category: { type: "string" },
          annualRm: { type: "string" },
          tenYearRm: { type: "string" },
          notes: { type: "string" },
        },
        required: ["category", "annualRm", "tenYearRm", "notes"],
      },
    },
    rivals: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          years: { type: "string" },
          priceRangeRm: { type: "string" },
          comparison: { type: "string" },
        },
        required: ["name", "years", "priceRangeRm", "comparison"],
      },
    },
    ppiChecklist: {
      type: "array",
      items: {
        type: "object",
        properties: {
          area: { type: "string" },
          item: { type: "string" },
          redFlag: { type: "string" },
        },
        required: ["area", "item", "redFlag"],
      },
    },
    tiktokUrl: {
      type: "string",
      description: "Optional https://www.tiktok.com/... URL if explicitly printed in the PDF",
    },
  },
  required: [
    "publicationType",
    "make",
    "model",
    "chassisCode",
    "year",
    "segment",
    "verdict",
    "verdictSummary",
    "targetMileageKm",
    "marketPriceRangeRm",
    "tenYearCostRm",
    "summary",
    "topFaults",
    "tags",
    "variants",
    "diagnosticThresholds",
    "ownerConsensus",
    "ownershipCosts",
    "rivals",
    "ppiChecklist",
  ],
};

async function withBackoff(fn, maxAttempts = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || err);
      const status = err?.status || err?.statusCode || 0;
      const transient = status === 429 || status >= 500 || /429|RESOURCE_EXHAUSTED|503|500|ECONNRESET/i.test(msg);
      if (!transient || attempt === maxAttempts) {
        throw err;
      }
      const delayMs = 3000 * Math.pow(2, attempt - 1);
      console.warn(`Transient Gemini error (attempt ${attempt}/${maxAttempts}), retrying in ${delayMs}ms: ${msg}`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastErr;
}

async function main() {
  requireEnv("GEMINI_API_KEY");
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const pdfPath = requireEnv("PDF_PATH");
  const pdfPublicUrl = requireEnv("PDF_PUBLIC_URL");
  const driveFileId = requireEnv("DRIVE_FILE_ID");
  const safeFilename = requireEnv("SAFE_FILENAME");
  const slug = requireEnv("SLUG");
  const forceOverwrite = process.env.FORCE_OVERWRITE === "true";

  if (!fs.existsSync(pdfPath)) {
    throw new Error(`PDF file not found at PDF_PATH: ${pdfPath}`);
  }

  const outDir = path.join(process.cwd(), "src", "content", "cars");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `${slug}.json`);

  if (fs.existsSync(outPath) && !forceOverwrite) {
    console.log(`Guide already exists at ${outPath} and FORCE_OVERWRITE is false. Skipping.`);
    return;
  }

  const pdfStats = fs.statSync(pdfPath);
  const ai = new GoogleGenAI({});
  let uploadedFile = null;

  try {
    console.log(`Uploading PDF (${pdfStats.size} bytes) to Gemini Files API...`);
    uploadedFile = await withBackoff(() =>
      ai.files.upload({
        file: pdfPath,
        config: { mimeType: "application/pdf", displayName: safeFilename },
      })
    );

    const prompt = [
      "You are an independent automotive workshop technical writer extracting structured data from a 'Know Your Car' used-car PDF buyer's guide.",
      `Source filename: ${safeFilename}`,
      "Rules:",
      "1. Extract ONLY facts, RM costs, mileage intervals, OBD-II codes, variants, rivals, and checklist items supported by the PDF. Do not invent fake affiliate links or dealer promotions.",
      "2. Keep prose blunt, practical, and plain English — zero hype or SaaS buzzwords.",
      "3. Ensure 'make', 'model', 'chassisCode', and 'year' are clearly populated (use filename hints if needed and consistent with the PDF).",
      "4. Only populate 'tiktokUrl' if an explicit https://www.tiktok.com/... URL appears in the PDF; otherwise leave it empty.",
      "5. Never include HTML tags or <script> tags in any field.",
      "6. Read the actual PDF content (not just the filename) to classify 'publicationType' as 'auction-list', 'comparison', or 'single-car':",
      "   - Use 'auction-list' if the PDF is a repossessed vehicle auction list, weekly auction research dossier, or bank/auction-house lot catalogue (listing multiple upcoming lots with reserve prices, auction dates, auction houses like Ng Chan Mau / G-Mart / Pickles / Bank Repo, or titled 'Auction This Week' / 'Malaysia Repo Auction Research Dossier').",
      "   - Use 'comparison' if the PDF is a full multi-car roundup, Top 5 / Top 10 / Best Cars list, or head-to-head shootout comparing 2 or more distinct models as its primary subject.",
      "   - Use 'single-car' if the PDF focuses on one specific car model/chassis (even if it includes a short rivals section or covers multiple trims/generations of the same model).",
      "7. If 'publicationType' is 'auction-list': set 'make' to 'Malaysia Repo Auction', 'chassisCode' to 'AUCTION', set both 'comparisonTitle' and 'model' to a clear dated headline (e.g. 'Malaysia Repo Auction List — 25 Dec 2026'), set 'auctionDate' to 'YYYY-MM-DD' (from the PDF content or filename), list key vehicles in 'featuredCars', list auction houses covered in 'auctionHouses', set 'marketPriceRangeRm' to the reserve price range, and summarize the top lots inside 'variants'.",
      "8. If 'publicationType' is 'comparison': do NOT force the PDF into a single car's make/model (never pick just the #1 ranked car). Set 'make' to 'Multi-Car', set both 'comparisonTitle' and 'model' to the clean comparison headline, list every distinct car compared in 'featuredCars', summarize each contender in 'variants', and leave 'auctionDate' empty and 'auctionHouses' empty.",
      "9. If 'publicationType' is 'single-car': leave 'comparisonTitle' and 'auctionDate' as empty strings, and 'featuredCars' and 'auctionHouses' as empty arrays.",
    ].join("\n");

    console.log(`Extracting structured guide using model: ${model}`);
    const interaction = await withBackoff(() =>
      ai.interactions.create({
        model,
        store: false,
        input: [
          {
            type: "document",
            uri: uploadedFile.uri,
            mime_type: uploadedFile.mimeType || "application/pdf",
          },
          { type: "text", text: prompt },
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: carGuideJsonSchema,
        },
      })
    );

    const rawText = interaction.output_text;
    if (!rawText) {
      throw new Error("Gemini returned empty output_text.");
    }

    const parsed = stripScriptTags(JSON.parse(rawText));
    const allowedTypes = new Set(["single-car", "comparison", "auction-list"]);
    const publicationType = allowedTypes.has(parsed.publicationType)
      ? parsed.publicationType
      : "single-car";
    const publishedAt = new Date().toISOString().slice(0, 10);
    const finalGuide = {
      ...parsed,
      publicationType,
      slug,
      pdfUrl: pdfPublicUrl,
      driveFileId,
      safeFilename,
      pdfFileSizeBytes: pdfStats.size,
      publishedAt,
      sampleGuide: false,
    };

    if (publicationType === "comparison" || publicationType === "auction-list") {
      const cleanTitle =
        typeof parsed.comparisonTitle === "string" && parsed.comparisonTitle.trim()
          ? parsed.comparisonTitle.trim()
          : String(parsed.model || "").trim();
      finalGuide.comparisonTitle = cleanTitle;

      const cleanedFeatured = Array.isArray(parsed.featuredCars)
        ? Array.from(
            new Set(
              parsed.featuredCars
                .filter((item) => typeof item === "string")
                .map((item) => item.trim())
                .filter(Boolean)
            )
          )
        : [];

      if (cleanedFeatured.length > 0) {
        finalGuide.featuredCars = cleanedFeatured;
      } else if (Array.isArray(parsed.variants)) {
        const fromVariants = Array.from(
          new Set(
            parsed.variants
              .map((v) => (v && typeof v.name === "string" ? v.name.trim() : ""))
              .filter(Boolean)
          )
        );
        if (fromVariants.length > 0) {
          finalGuide.featuredCars = fromVariants;
        } else {
          delete finalGuide.featuredCars;
        }
      } else {
        delete finalGuide.featuredCars;
      }

      if (publicationType === "auction-list") {
        const rawAuctionDate =
          typeof parsed.auctionDate === "string" ? parsed.auctionDate.trim() : "";
        finalGuide.auctionDate = /^\d{4}-\d{2}-\d{2}$/.test(rawAuctionDate)
          ? rawAuctionDate
          : publishedAt;

        const cleanedHouses = Array.isArray(parsed.auctionHouses)
          ? Array.from(
              new Set(
                parsed.auctionHouses
                  .filter((item) => typeof item === "string")
                  .map((item) => item.trim())
                  .filter(Boolean)
              )
            )
          : [];
        if (cleanedHouses.length > 0) {
          finalGuide.auctionHouses = cleanedHouses;
        } else {
          delete finalGuide.auctionHouses;
        }
      } else {
        delete finalGuide.auctionDate;
        delete finalGuide.auctionHouses;
      }
    } else {
      if (typeof finalGuide.comparisonTitle !== "string" || !finalGuide.comparisonTitle.trim()) {
        delete finalGuide.comparisonTitle;
      }
      if (!Array.isArray(finalGuide.featuredCars) || finalGuide.featuredCars.length === 0) {
        delete finalGuide.featuredCars;
      }
      delete finalGuide.auctionDate;
      delete finalGuide.auctionHouses;
    }

    const safeTikTokUrl = sanitizeOptionalTikTokUrl(parsed.tiktokUrl);
    if (safeTikTokUrl) {
      finalGuide.tiktokUrl = safeTikTokUrl;
    } else {
      delete finalGuide.tiktokUrl;
    }

    const safeSlides = sanitizeOptionalSlides(parsed.tiktokSlides);
    if (safeSlides) {
      finalGuide.tiktokSlides = safeSlides;
    } else {
      delete finalGuide.tiktokSlides;
    }

    fs.writeFileSync(outPath, `${JSON.stringify(finalGuide, null, 2)}\n`, "utf8");
    console.log(`Successfully wrote ${outPath}`);
  } finally {
    if (uploadedFile?.name) {
      try {
        await ai.files.delete({ name: uploadedFile.name });
      } catch (cleanupErr) {
        console.warn(`Non-fatal: failed to delete remote Gemini file ${uploadedFile.name}:`, cleanupErr?.message || cleanupErr);
      }
    }
  }
}

main().catch((err) => {
  console.error("Extraction failed:", err?.message || err);
  process.exit(1);
});
