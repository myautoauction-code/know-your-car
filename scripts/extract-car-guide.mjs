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
    const finalGuide = {
      ...parsed,
      slug,
      pdfUrl: pdfPublicUrl,
      driveFileId,
      safeFilename,
      pdfFileSizeBytes: pdfStats.size,
      publishedAt: new Date().toISOString().slice(0, 10),
      sampleGuide: false,
    };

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
