import Link from "next/link";
import { ImageTool } from "@/components/ImageTool";
import { HeicNote } from "@/components/HeicNote";
import { JsonLd } from "@/components/JsonLd";
import { absolute, AUTHOR_URL, SITE_NAME } from "@/lib/site";
import { TOOLS, type Tool } from "@/lib/tools";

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
