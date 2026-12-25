import fs from "node:fs";
import path from "node:path";

export interface CarVariant {
  name: string;
  engine: string;
  transmission: string;
  years: string;
  recommendation: "RECOMMENDED" | "ACCEPTABLE" | "AVOID";
  notes: string;
}

export interface DiagnosticThreshold {
  mileageKm: string;
  system: string;
  fault: string;
  obdCodes: string;
  symptoms: string;
  repairCostRm: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
}

export interface OwnershipCostItem {
  category: string;
  annualRm: string;
  tenYearRm: string;
  notes: string;
}

export interface PeriodRival {
  name: string;
  years: string;
  priceRangeRm: string;
  comparison: string;
}

export interface PpiCheckItem {
  area: string;
  item: string;
  redFlag: string;
}

export type PublicationType = "single-car" | "comparison" | "auction-list";

export interface CarGuide {
  make: string;
  model: string;
  chassisCode: string;
  year: string;
  slug: string;
  pdfUrl: string;
  segment: string;
  publicationType?: PublicationType;
  comparisonTitle?: string;
  featuredCars?: string[];
  auctionDate?: string;
  auctionHouses?: string[];
  verdict: "BUY" | "INSPECT" | "AVOID";
  verdictSummary: string;
  targetMileageKm: string;
  marketPriceRangeRm: string;
  tenYearCostRm: string;
  summary: string;
  topFaults: string[];
  tags: string[];
  variants: CarVariant[];
  diagnosticThresholds: DiagnosticThreshold[];
  ownerConsensus: {
    summary: string;
    strengths: string[];
    weaknesses: string[];
    mechanicQuote: string;
  };
  ownershipCosts: OwnershipCostItem[];
  rivals: PeriodRival[];
  ppiChecklist: PpiCheckItem[];
  tiktokUrl?: string;
  tiktokSlides?: string[];
  publishedAt: string;
  pdfFileSizeBytes?: number;
  sampleGuide?: boolean;
}

export function getAllCarGuides(): CarGuide[] {
  const carsDir = path.join(process.cwd(), "src", "content", "cars");
  if (!fs.existsSync(carsDir)) {
    return [];
  }

  const files = fs
    .readdirSync(carsDir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const guides: CarGuide[] = [];
  for (const file of files) {
    const fullPath = path.join(carsDir, file);
    const raw = fs.readFileSync(fullPath, "utf8");
    const parsed = JSON.parse(raw) as CarGuide;
    guides.push(parsed);
  }

  return guides.sort((a, b) => {
    const dateDiff = (b.publishedAt || "").localeCompare(a.publishedAt || "");
    if (dateDiff !== 0) return dateDiff;
    return `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`);
  });
}

export function isComparisonGuide(guide: CarGuide): boolean {
  return guide.publicationType === "comparison";
}

export function isAuctionGuide(guide: CarGuide): boolean {
  return guide.publicationType === "auction-list";
}

export function getSingleCarGuides(): CarGuide[] {
  return getAllCarGuides().filter((g) => !isComparisonGuide(g) && !isAuctionGuide(g));
}

export function getComparisonGuides(): CarGuide[] {
  return getAllCarGuides().filter((g) => isComparisonGuide(g));
}

export function getAuctionGuides(): CarGuide[] {
  return getAllCarGuides()
    .filter((g) => isAuctionGuide(g))
    .sort((a, b) => {
      const auctionDateDiff = (b.auctionDate || b.publishedAt || "").localeCompare(
        a.auctionDate || a.publishedAt || ""
      );
      if (auctionDateDiff !== 0) return auctionDateDiff;
      const pubDiff = (b.publishedAt || "").localeCompare(a.publishedAt || "");
      if (pubDiff !== 0) return pubDiff;
      return b.slug.localeCompare(a.slug);
    });
}

export function getGuideDisplayTitle(guide: CarGuide): string {
  if (isComparisonGuide(guide) || isAuctionGuide(guide)) {
    return (guide.comparisonTitle || guide.model).trim();
  }
  return `${guide.make} ${guide.model}`.trim();
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "Printable A4 PDF";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB PDF`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB PDF`;
}
