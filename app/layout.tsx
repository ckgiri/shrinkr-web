import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ServiceWorker } from "@/components/ServiceWorker";
import { AUTHOR_URL, GITHUB_URL, NPM_URL, SITE_URL, SPONSOR_URL } from "@/lib/site";
import { HOME, NAV_SLUGS, TOOLS } from "@/lib/tools";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: HOME.title,
  description: HOME.description,
  applicationName: "shrinkr",
  authors: [{ name: "CK Giri", url: AUTHOR_URL }],
  openGraph: { siteName: "shrinkr", type: "website", locale: "en" },
  twitter: { card: "summary_large_image" },
  appleWebApp: { title: "shrinkr", capable: true, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1117" },
  ],
  colorScheme: "light dark",
};

const nav = NAV_SLUGS.map((slug) => TOOLS.find((t) => t.slug === slug)!);

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <header className="top">
          <div className="wrap top-inner">
            <Link href="/" className="logo" aria-label="shrinkr home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-64.png" alt="" width={28} height={28} />
              <span>shrinkr</span>
            </Link>
            <nav aria-label="Image tools" className="nav">
              {nav.map((t) => (
                <Link key={t.slug} href={`/${t.slug}`}>
                  {t.name}
                </Link>
              ))}
              <Link href="/developers">Developers</Link>
            </nav>
          </div>
        </header>
        <main id="main" className="wrap">
          {children}
        </main>
        <footer className="foot">
          <div className="wrap foot-inner">
            <div className="foot-about">
              <p>
                <strong>shrinkr</strong> compresses, resizes and converts images, and removes EXIF metadata. Images are processed in your browser and never uploaded.
              </p>
              <p className="foot-links">
                <span>Open source · MIT</span>
                <a href={GITHUB_URL}>GitHub</a>
                <a href={NPM_URL}>npm</a>
                <a href={SPONSOR_URL}>Sponsor</a>
                <Link href="/privacy">Privacy</Link>
              </p>
              <p>
                Made by <a href={AUTHOR_URL}>CK Giri</a>
              </p>
            </div>
            <nav className="foot-tools" aria-label="All tools">
              <h2>Tools</h2>
              <ul>
                <li>
                  <Link href="/">Image compressor</Link>
                </li>
                {TOOLS.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/${t.slug}`}>{t.h1}</Link>
                  </li>
                ))}
                <li>
                  <Link href="/developers">For developers</Link>
                </li>
              </ul>
            </nav>
          </div>
        </footer>
        <ServiceWorker />
      </body>
    </html>
  );
}
