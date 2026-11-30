import type { Metadata } from "next";
import { GITHUB_URL, NPM_URL } from "@/lib/site";

const title =
  "Shrinkr for developers – resize, compress and strip EXIF in your app";
const description =
  "Add the image tools from this site to your own app with the shrinkr npm package: resize, compress, convert and remove EXIF metadata in the browser. Zero dependencies, MIT.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/developers" },
  openGraph: { title, description, url: "/developers" },
};

const SAMPLES: [string, string, string][] = [
  [
    "resize",
    "Resize and compress before upload",
    `import { shrink } from "shrinkr/browser";

const small = await shrink(file); // fits 2048×2048, WebP, metadata removed
const smaller = await shrink(file, { maxWidth: 1200, quality: 0.7 });
const underOneMb = await shrink(file, { maxBytes: 1_000_000 });`,
  ],
  [
    "exact",
    "Exact size: avatars and thumbnails",
    `const avatar = await shrink(file, { width: 400, height: 400, fit: "cover" });
const boxed = await shrink(file, { width: 400, height: 400, fit: "contain", background: "#fff" });`,
  ],
  [
    "convert",
    "Convert",
    `import { convert } from "shrinkr/browser";

const jpeg = await convert(pngFile, "jpeg"); // transparent areas become white
const webp = await convert(file, "webp", { quality: 0.9 });`,
  ],
  [
    "batch",
    "Many files with progress and cancel",
    `import { shrinkAll } from "shrinkr/browser";

const controller = new AbortController(); // controller.abort() cancels
const results = await shrinkAll(input.files, {
  concurrency: 2,
  signal: controller.signal,
  onProgress: ({ done, total }) => (bar.value = done / total),
});`,
  ],
  [
    "metadata",
    "Read and remove metadata (browser and Node.js)",
    `import { readMetadata, stripMetadata } from "shrinkr";

const meta = await readMetadata(file);
meta.gps;         // { latitude: 51.5007, longitude: -0.1246 }
meta.camera;      // { make: "Apple", model: "iPhone 15 Pro" }
meta.privateData; // ["gps", "date", "serial", "software"]

const clean = await stripMetadata(file); // same pixels, no GPS`,
  ],
];

export default function Developers() {
  return (
    <article className="prose">
      <header className="hero">
        <p className="eyebrow">Developers</p>
        <h1>Use Shrinkr in your app</h1>
        <p className="lead">
          This site is built on <a href={GITHUB_URL}>shrinkr</a>, an open-source
        npm package. Resize, compress and convert images in the browser before
        they are uploaded, and remove EXIF metadata such as GPS location in the
        browser or in Node.js. Zero dependencies, TypeScript types included, MIT
          license.
        </p>
      </header>

      <div className="code-block">
        <div className="code-head">
          <span>Install</span>
        </div>
        <pre>
          <code>npm install shrinkr</code>
        </pre>
      </div>

      <p className="btn-row">
        <a className="btn btn-primary" href={GITHUB_URL}>
          Docs on GitHub
        </a>
        <a className="btn" href={NPM_URL}>
          shrinkr on npm
        </a>
      </p>

      {SAMPLES.map(([id, heading, code]) => (
        <section key={id} aria-labelledby={id}>
          <h2 id={id}>{heading}</h2>
          <div className="code-block">
            <pre>
              <code>{code}</code>
            </pre>
          </div>
        </section>
      ))}

      <section aria-labelledby="notes">
        <h2 id="notes">Good to know</h2>
        <ul>
          <li>
            <code>shrinkr/browser</code> runs in a Web Worker when the browser
            supports <code>OffscreenCanvas</code>, and on the main thread
            otherwise (for example when a Content-Security-Policy blocks{" "}
            <code>blob:</code> workers).
          </li>
          <li>
            HEIC is decoded only where the browser can (Safari). Elsewhere, pass
            a <code>decode</code> function that uses a HEIC decoder of your
            choice.
          </li>
          <li>
            On a server, <code>shrinkr/node</code> strips metadata from uploaded
            files losslessly, without an image library.
          </li>
        </ul>
      </section>
    </article>
  );
}
