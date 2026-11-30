import type { MetadataRoute } from "next";
import { HOME } from "@/lib/tools";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "shrinkr – image compressor, resizer and converter",
    short_name: "shrinkr",
    description: HOME.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#a21caf",
    categories: ["photo", "utilities", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
