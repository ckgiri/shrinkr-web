import type { Metadata } from "next";
import { GITHUB_URL } from "@/lib/site";

const title = "Privacy | Shrinkr";
const description = "Shrinkr processes images in your browser. Images are never uploaded. No cookies, no accounts, no tracking.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/privacy" },
  openGraph: { title, description, url: "/privacy" },
};

export default function Privacy() {
  return (
    <article className="prose">
      <header className="hero">
        <h1>Privacy</h1>
        <p className="lead">Short version: your images stay on your device.</p>
      </header>

      <h2>Your images</h2>
      <p>
        Images are opened, resized, compressed, converted and cleaned by JavaScript running in your browser. They are never uploaded to a server, and nobody else can see them. When
        you close or reload the page, they are gone from memory. You can check this yourself: the tools keep working with your network turned off once the page has loaded.
      </p>

      <h2>Cookies and tracking</h2>
      <p>The site sets no cookies, has no accounts and loads no analytics, advertising or tracking scripts. It makes no requests to other websites.</p>

      <h2>Hosting</h2>
      <p>
        The site is hosted on Vercel. Like any web host, Vercel receives standard request information (such as IP address, browser and the page requested) to serve the pages and
        protect against abuse. These requests never contain your images.
      </p>

      <h2>Offline use</h2>
      <p>The site stores its own pages and scripts in your browser&apos;s cache so it can work offline. It does not store your images. You can clear it in your browser settings.</p>

      <h2>Open source</h2>
      <p>
        The image processing is done by <a href={GITHUB_URL}>shrinkr</a>, an open-source library (MIT). You can read the code to see exactly what it does.
      </p>
    </article>
  );
}
