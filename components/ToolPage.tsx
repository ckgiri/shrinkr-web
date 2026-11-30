import Link from "next/link";
import { ImageTool } from "@/components/ImageTool";
import { HeicNote } from "@/components/HeicNote";
import { JsonLd } from "@/components/JsonLd";
import { absolute, AUTHOR_URL, SITE_NAME } from "@/lib/site";
import { TOOLS, type Tool } from "@/lib/tools";

/** Short trust badges under the intro. Icons are simple 24×24 line paths. */
const TRUST = [
  { label: "100% free", icon: "M20 6 9 17l-5-5" },
  { label: "No sign-up", icon: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M17 8l5 5M22 8l-5 5" },
  { label: "Very fast", icon: "M13 2 3 14h9l-1 8 10-12h-9l1-8z" },
  { label: "Never uploaded", icon: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" },
  { label: "No watermark", icon: "M3 3l18 18M21 15V5a2 2 0 0 0-2-2H9M3 7v12a2 2 0 0 0 2 2h12" },
  { label: "Works offline", icon: "M12 20h.01M8.5 16.5a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 14 0M2 8.8a15 15 0 0 1 20 0" },
];

/** A tool page: heading and intro, the image tool with the page's preset, how it works, FAQ and structured data. */
export function ToolPage({ tool, children }: { tool: Tool; children?: React.ReactNode }) {
  const path = tool.slug ? `/${tool.slug}` : "/";
  const app = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: tool.slug ? `${SITE_NAME}: ${tool.h1}` : SITE_NAME,
    url: absolute(path),
    description: tool.description,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any (runs in the browser)",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: { "@type": "Person", name: "CK Giri", url: AUTHOR_URL },
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: tool.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      <JsonLd data={app} />
      <JsonLd data={faq} />
      <section className="hero">
        <h1>{tool.h1}</h1>
        <p className="lead">{tool.intro}</p>
        <ul className="trust" aria-label="Why use Shrinkr">
          {TRUST.map((t) => (
            <li key={t.label}>
              <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false">
                <path d={t.icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t.label}
            </li>
          ))}
        </ul>
      </section>
      {tool.preset.heic && <HeicNote />}
      <ImageTool preset={tool.preset} />

      <section aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className="steps">
          {tool.steps.map((s, i) => (
            <li key={i}>
              <span className="step-n" aria-hidden="true">
                {i + 1}
              </span>
              <p>{s}</p>
            </li>
          ))}
        </ol>
      </section>

      {children}

      <section aria-labelledby="faq">
        <h2 id="faq">Frequently asked questions</h2>
        <div className="faq">
          {tool.faq.map((f) => (
            <div key={f.q} className="faq-item">
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="more">
        <h2 id="more">More image tools</h2>
        <ul className="tool-grid">
          {TOOLS.filter((t) => t.slug !== tool.slug).map((t) => (
            <li key={t.slug}>
              <Link href={`/${t.slug}`}>
                <strong>{t.h1}</strong>
                <span>{t.description.split(". ")[0]}.</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
