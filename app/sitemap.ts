import type { MetadataRoute } from "next";
import { absolute } from "@/lib/site";
import { TOOLS } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absolute("/"), changeFrequency: "monthly", priority: 1 },
    ...TOOLS.map((t) => ({ url: absolute(`/${t.slug}`), changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: absolute("/developers"), changeFrequency: "monthly", priority: 0.5 },
    { url: absolute("/privacy"), changeFrequency: "yearly", priority: 0.3 },
  ];
}
