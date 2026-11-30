<p align="center">
  <a href="https://shrinkr-app.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ckgiri/shrinkr/main/docs/shrinkr-logo-dark.png">
      <img src="https://raw.githubusercontent.com/ckgiri/shrinkr/main/docs/shrinkr-logo.png" alt="shrinkr" width="300">
    </picture>
  </a>
</p>

# shrinkr-web

The website for [shrinkr](https://github.com/ckgiri/shrinkr): a free online image compressor, resizer and converter, with EXIF metadata removal. Images are processed in the browser and never uploaded.

**Live: [shrinkr-app.vercel.app](https://shrinkr-app.vercel.app)**

It uses the published npm package: `shrinkr/browser` for resizing, compressing and converting, and `shrinkr` for reading and removing metadata.

## Pages

| Path | What it is |
|---|---|
| `/` | The main tool: drop many images, resize (fit within or exact size with crop, pad or stretch), format (WebP, JPEG, PNG or keep), quality, target size in KB, and "Remove EXIF metadata". Per-file progress, cancel, before and after size and dimensions, what metadata was removed, download each file or all as a ZIP |
| `/compress-image` | Compress, keeping the format and size |
| `/resize-image` | Resize to a maximum or exact size |
| `/convert-to-webp` | Convert to WebP |
| `/png-to-jpg`, `/jpg-to-png`, `/webp-to-jpg` | Format conversion |
| `/heic-to-jpg` | HEIC to JPG where the browser can decode HEIC (Safari), with a clear message elsewhere |
| `/remove-exif` | Lossless metadata removal with `stripMetadata`: the image isn't re-compressed |
| `/image-metadata-viewer` | Shows EXIF, GPS (with an OpenStreetMap link), camera, serial number, software and metadata blocks. Read-only |
| `/developers` | `npm install shrinkr` and code samples |
| `/privacy` | No uploads, no cookies, no tracking |

Every tool page has its own title, description, canonical URL, "How it works", FAQ, and JSON-LD (`WebApplication` and `FAQPage`). There's also `sitemap.xml`, `robots.txt`, an Open Graph image and a web app manifest.

## How it works

- Pages are static (prerendered at build time). The image tool is a client component.
- The shrinkr module is loaded with a dynamic `import()` when the browser is idle or on first use, so it isn't part of the first page load. `fflate` (for the ZIP) is loaded only when "Download all as ZIP" is clicked.
- Batches use `shrinkAll` with `concurrency: 2`, `onProgress` and an `AbortSignal` for Cancel.
- With "Remove EXIF metadata" off, the EXIF block is copied back into JPEG output (with orientation reset, as the pixels are already upright). Other formats are saved without metadata. See [lib/keep-exif.ts](lib/keep-exif.ts).
- A small service worker ([public/sw.js](public/sw.js)) caches the pages and their scripts so the tools work offline after the first visit. It handles only same-origin GET requests: pages are network first, `/_next/static/*` is cache first.
- No analytics, no cookies, no external requests.

## Security headers

Set in [next.config.ts](next.config.ts): a Content-Security-Policy, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, COOP and a `Permissions-Policy`. The CSP allows `worker-src blob:` because shrinkr runs its Web Worker from a Blob URL (if a policy ever blocked it, shrinkr would fall back to the main thread), and `img-src blob: data:` for previews of local files. Because pages are static, there's no per-request nonce, so `script-src` includes `'unsafe-inline'` for Next.js's inline bootstrap scripts. Nothing is loaded from other origins.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
npm run start
```

`npm install` works once shrinkr 1.0.0 is published to npm. Until then, build shrinkr and install it from a tarball without saving it:

```bash
cd ../shrinkr && npm run build && npm pack --pack-destination /tmp
cd ../shrinkr-web && npm install --no-save /tmp/shrinkr-1.0.0.tgz
```

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/ckgiri/shrinkr-web)

No environment variables or secrets are needed. Optionally set `NEXT_PUBLIC_SITE_URL` (for example `https://shrinkr.dev`) so canonical URLs, the sitemap and Open Graph tags use your domain; the default is `https://shrinkr-app.vercel.app`.

## License

MIT
