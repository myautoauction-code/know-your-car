import type { APIRoute } from "astro";
import { getSingleCarGuides } from "../lib/cars";

export const GET: APIRoute = () => {
  const guides = getSingleCarGuides().map((g) => ({
    slug: g.slug,
    make: g.make,
    model: g.model,
    chassisCode: g.chassisCode,
    year: g.year,
    segment: g.segment,
    verdict: g.verdict,
    targetMileageKm: g.targetMileageKm,
    marketPriceRangeRm: g.marketPriceRangeRm,
    tenYearCostRm: g.tenYearCostRm,
    summary: g.summary,
    topFaults: g.topFaults || [],
    tags: g.tags || [],
    publishedAt: g.publishedAt,
    sampleGuide: Boolean(g.sampleGuide),
  }));

  return new Response(JSON.stringify(guides), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
};
