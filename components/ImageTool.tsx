"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { ImageMetadata, ShrinkOptions } from "shrinkr/browser";
import { formatBytes, formatSize, osmLink, percentSaved, privateLabel, shortLabel, uniqueNames } from "@/lib/format";
import { copyExif } from "@/lib/keep-exif";
import type { FitChoice, FormatChoice, Preset, ResizeChoice } from "@/lib/tools";

type Status = "ready" | "waiting" | "working" | "done" | "error" | "cancelled";

interface Item {
  id: number;
  file: File;
  /** Object URL of the input, for the thumbnail. */
  inputUrl: string;
  /** undefined while reading, null when the file has no readable metadata. */
  meta?: ImageMetadata | null;
  status: Status;
  output?: File;
  outputUrl?: string;
  outWidth?: number;
  outHeight?: number;
  afterMeta?: ImageMetadata | null;
  removed?: string[];
  skipped?: boolean;
  error?: string;
}

interface Options {
  format: FormatChoice;
  resize: ResizeChoice;
  maxWidth: number;
  maxHeight: number;
  width: number;
  height: number;
  fit: FitChoice;
  quality: number;
  maxKB: number;
  removeMetadata: boolean;
}

const CONCURRENCY = 2;
const NO_LIMIT = 100_000;

/** Loads the shrinkr browser module on demand, so it isn't part of the first page load. */
function loadShrinkr() {
  return import("shrinkr/browser");
}

function errorMessage(err: unknown): string {
  const e = err as { code?: string; message?: string; name?: string };
  switch (e?.code) {
    case "ERR_HEIC_UNSUPPORTED":
      return "This browser can't open HEIC images. Open this page in Safari (Mac, iPhone or iPad), or use a JPEG.";
    case "ERR_DECODE":
      return "This browser couldn't open this image. It may be damaged or in a format the browser doesn't support.";
    case "ERR_UNSUPPORTED_FORMAT":
      return "This file type isn't supported. Use JPEG, PNG, WebP, HEIC or AVIF.";
    case "ERR_CORRUPT":
      return "The file looks damaged and couldn't be read.";
    case "ERR_MAX_BYTES":
      return "The image couldn't be made small enough for the target size.";
    case "ERR_FORMAT_UNSUPPORTED":
      return "This browser can't save images in that format.";
    default:
      return e?.message || "Something went wrong with this image.";
  }
}

/** What private data was in `before` but isn't in `after`. */
function removedKinds(before: ImageMetadata | null | undefined, after: ImageMetadata | null | undefined): string[] {
  if (!before) return [];
  const left = new Set(after?.privateData ?? []);
  const out: string[] = before.privateData.filter((k) => !left.has(k));
  if (before.camera && (before.camera.make || before.camera.model) && !after?.camera) out.unshift("camera");
  // Show the ones people care about first.
  const order = ["gps", "camera", "date", "serial"];
  return out.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
}

function isAbort(err: unknown): boolean {
  return (err as { name?: string })?.name === "AbortError";
}

export function ImageTool({ preset }: { preset: Preset }) {
  const mode = preset.mode;
  const uid = useId();
  const [items, setItems] = useState<Item[]>([]);
  const [opts, setOpts] = useState<Options>({
    format: preset.format,
    resize: preset.resize,
    maxWidth: preset.maxWidth,
    maxHeight: preset.maxHeight,
    width: preset.width,
    height: preset.height,
    fit: preset.fit,
    quality: preset.quality,
    maxKB: preset.maxKB,
    removeMetadata: preset.removeMetadata,
  });
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [status, setStatus] = useState("");
  const [dragging, setDragging] = useState(false);
  const [zipping, setZipping] = useState(false);
  const nextId = useRef(1);
  const controller = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;

  const update = useCallback((id: number, patch: Partial<Item>) => {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  // Warm up: fetch the shrinkr module once the browser is idle, so the first click is instant
  // (and the service worker caches it for offline use).
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const start = () => void loadShrinkr().catch(() => {});
    if (w.requestIdleCallback) w.requestIdleCallback(start);
    else setTimeout(start, 1500);
  }, []);

  // Free the object URLs when leaving the page.
  useEffect(
    () => () => {
      for (const it of itemsRef.current) {
        URL.revokeObjectURL(it.inputUrl);
        if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
      }
    },
    [],
  );

  const addFiles = useCallback(
    async (list: FileList | File[]) => {
      const files = Array.from(list).filter((f) => f.size > 0);
      if (files.length === 0) return;
      const added: Item[] = files.map((file) => ({
        id: nextId.current++,
        file,
        inputUrl: URL.createObjectURL(file),
        status: "ready",
      }));
      setItems((prev) => [...prev, ...added]);
      setStatus(`${added.length} ${added.length === 1 ? "image" : "images"} added.`);
      const { readMetadata } = await loadShrinkr();
      for (const it of added) {
        readMetadata(it.file).then(
          (meta) => update(it.id, { meta }),
          () => update(it.id, { meta: null }),
        );
      }
    },
    [update],
  );

  // Paste images from the clipboard anywhere on the page.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (files.length) {
        event.preventDefault();
        void addFiles(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [addFiles]);

  function clearAll() {
    controller.current?.abort();
    for (const it of items) {
      URL.revokeObjectURL(it.inputUrl);
      if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
    }
    setItems([]);
    setProgress({ done: 0, total: 0 });
    setStatus("List cleared.");
  }

  function removeItem(id: number) {
    const it = items.find((i) => i.id === id);
    if (!it) return;
    URL.revokeObjectURL(it.inputUrl);
    if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
    setItems((list) => list.filter((i) => i.id !== id));
  }

  function shrinkOptions(signal: AbortSignal): ShrinkOptions {
    const o: ShrinkOptions = { format: opts.format, quality: opts.quality / 100, signal };
    if (opts.maxKB > 0) o.maxBytes = Math.round(opts.maxKB * 1000);
    if (opts.resize === "none") {
      o.maxWidth = NO_LIMIT;
      o.maxHeight = NO_LIMIT;
    } else if (opts.resize === "max") {
      o.maxWidth = opts.maxWidth || NO_LIMIT;
      o.maxHeight = opts.maxHeight || NO_LIMIT;
    } else {
      o.width = opts.width;
      o.height = opts.height;
      o.fit = opts.fit;
      o.background = opts.format === "jpeg" ? "#ffffff" : undefined;
    }
    if (o.background === undefined) delete o.background;
    return o;
  }

  async function finish(id: number, before: ImageMetadata | null | undefined, original: File, output: File, skipped: boolean): Promise<number> {
    const shrinkr = await loadShrinkr();
    let result = output;
    if (mode === "shrink" && !opts.removeMetadata && output !== original) {
      // Re-encoding drops metadata; put the EXIF back for JPEG output when asked to keep it.
      const merged = copyExif(new Uint8Array(await original.arrayBuffer()), new Uint8Array(await output.arrayBuffer()));
      if (merged) result = new File([merged as BlobPart], output.name, { type: output.type });
    }
    let afterMeta: ImageMetadata | null = null;
    try {
      afterMeta = await shrinkr.readMetadata(result);
    } catch {
      afterMeta = null;
    }
    update(id, {
      status: "done",
      output: result,
      outputUrl: URL.createObjectURL(result),
      outWidth: afterMeta?.width,
      outHeight: afterMeta?.height,
      afterMeta,
      removed: removedKinds(before, afterMeta),
      skipped,
    });
    return result.size;
  }

  async function start() {
    const queue = items.filter((it) => it.status !== "working");
    if (queue.length === 0 || running) return;
    // Reset earlier results.
    for (const it of queue) if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
    const ids = queue.map((it) => it.id);
    setItems((list) =>
      list.map((it) =>
        ids.includes(it.id)
          ? { ...it, status: "waiting", output: undefined, outputUrl: undefined, afterMeta: undefined, removed: undefined, error: undefined, skipped: undefined }
          : it,
      ),
    );
    const ac = new AbortController();
    controller.current = ac;
    setRunning(true);
    setProgress({ done: 0, total: queue.length });
    setStatus(`Processing ${queue.length} ${queue.length === 1 ? "image" : "images"}…`);

    const pending: Promise<void>[] = [];
    const sizes = { before: 0, after: 0, done: 0, failed: 0 };
    const track = (original: File, work: Promise<number>) =>
      pending.push(
        work.then(
          (size) => {
            sizes.before += original.size;
            sizes.after += size;
            sizes.done++;
          },
          () => {
            sizes.failed++;
          },
        ),
      );
    const markWorking = (done: number, settled: Set<number>) => {
      const started = Math.min(queue.length, done + CONCURRENCY);
      setItems((list) =>
        list.map((it) => {
          const i = ids.indexOf(it.id);
          return i >= 0 && i < started && !settled.has(i) && it.status === "waiting" ? { ...it, status: "working" } : it;
        }),
      );
    };

    try {
      const shrinkr = await loadShrinkr();
      const settled = new Set<number>();
      if (mode === "strip") {
        // Lossless: only the metadata blocks are removed, the image data is copied as is.
        for (let i = 0; i < queue.length; i++) {
          if (ac.signal.aborted) throw ac.signal.reason;
          markWorking(i, settled);
          const it = queue[i]!;
          try {
            const clean = await shrinkr.stripMetadata(it.file, { remove: "all" });
            track(it.file, finish(it.id, it.meta, it.file, clean, false));
          } catch (err) {
            update(it.id, { status: "error", error: errorMessage(err) });
            sizes.failed++;
          }
          settled.add(i);
          setProgress({ done: i + 1, total: queue.length });
        }
      } else {
        markWorking(0, settled);
        const results = await shrinkr.shrinkAll(
          queue.map((it) => it.file),
          {
            ...shrinkOptions(ac.signal),
            concurrency: CONCURRENCY,
            onProgress: ({ done, total, index, result, error }) => {
              settled.add(index);
              const it = queue[index]!;
              if (result) track(it.file, finish(it.id, it.meta, it.file, result, result === it.file));
              else {
                update(it.id, { status: "error", error: errorMessage(error) });
                sizes.failed++;
              }
              setProgress({ done, total });
              setStatus(`Processed ${done} of ${total}…`);
              markWorking(done, settled);
            },
          },
        );
        // shrinkAll's reports know when a file was returned untouched.
        await Promise.all(pending);
        results.forEach((r, i) => {
          if (r.report?.skipped) update(queue[i]!.id, { skipped: true });
        });
      }
      await Promise.all(pending);
      const saved = percentSaved(sizes.before, sizes.after);
      setStatus(
        `Done. ${sizes.done} of ${ids.length} ${ids.length === 1 ? "image" : "images"} ready` +
          (mode === "shrink" && sizes.before > 0
            ? `: ${formatBytes(sizes.before)} → ${formatBytes(sizes.after)} (${saved >= 0 ? `${saved}% smaller` : `${-saved}% bigger`})`
            : "") +
          (sizes.failed ? `. ${sizes.failed} failed.` : "."),
      );
    } catch (err) {
      await Promise.allSettled(pending);
      if (isAbort(err) || ac.signal.aborted) {
        setItems((list) => list.map((it) => (ids.includes(it.id) && (it.status === "waiting" || it.status === "working") ? { ...it, status: "cancelled" } : it)));
        setStatus("Cancelled. Finished images are still available.");
      } else {
        setStatus(errorMessage(err));
        setItems((list) => list.map((it) => (ids.includes(it.id) && (it.status === "waiting" || it.status === "working") ? { ...it, status: "error", error: errorMessage(err) } : it)));
      }
    } finally {
      setRunning(false);
      controller.current = null;
    }
  }

  function cancel() {
    controller.current?.abort();
  }

  async function downloadZip() {
    const done = items.filter((it) => it.status === "done" && it.output);
    if (done.length === 0) return;
    setZipping(true);
    try {
      const { zipSync } = await import("fflate");
      const names = uniqueNames(done.map((it) => it.output!.name));
      const entries: Record<string, [Uint8Array, { level: 0 }]> = {};
      for (let i = 0; i < done.length; i++) {
        // Images are already compressed, so store them without deflate: faster and no bigger.
        entries[names[i]!] = [new Uint8Array(await done[i]!.output!.arrayBuffer()), { level: 0 }];
      }
      const zip = zipSync(entries);
      const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "shrinkr-images.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setStatus(`ZIP file with ${done.length} ${done.length === 1 ? "image" : "images"} downloaded.`);
    } finally {
      setZipping(false);
    }
  }

  const set = <K extends keyof Options>(key: K, value: Options[K]) => setOpts((o) => ({ ...o, [key]: value }));
  const doneCount = items.filter((it) => it.status === "done").length;
  const id = (name: string) => `${uid}-${name}`;
  const qualityOff = opts.format === "png";

  return (
    <div className="tool">
      <div
        className={`drop${dragging ? " drop-active" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) void addFiles(e.dataTransfer.files);
        }}
      >
        <svg className="drop-icon" viewBox="0 0 24 24" width="36" height="36" aria-hidden="true">
          <path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="drop-title">Drop images here</p>
        <p className="drop-sub">or</p>
        <input
          ref={inputRef}
          id={id("file")}
          className="sr-only"
          type="file"
          accept={preset.accept}
          multiple
          onChange={(e) => {
            if (e.target.files) void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <label htmlFor={id("file")} className="btn btn-primary">
          Choose images
        </label>
        <p className="drop-note">JPEG, PNG, WebP{preset.heic ? ", HEIC" : ""} · you can also paste · processed on your device, never uploaded</p>
      </div>

      {mode === "shrink" && (
        <fieldset className="options" disabled={running}>
          <legend className="sr-only">Options</legend>
          <div className="opt">
            <span className="opt-label" id={id("resize-label")}>
              Resize
            </span>
            <div className="seg" role="radiogroup" aria-labelledby={id("resize-label")}>
              {(
                [
                  ["none", "Original size"],
                  ["max", "Fit within"],
                  ["exact", "Exact size"],
                ] as [ResizeChoice, string][]
              ).map(([value, label]) => (
                <label key={value} className="seg-item">
                  <input type="radio" name={id("resize")} value={value} checked={opts.resize === value} onChange={() => set("resize", value)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <div className="opt-row">
              {opts.resize === "max" && (
                <>
                  <label className="num">
                    <span>Max width</span>
                    <input type="number" inputMode="numeric" min={1} max={NO_LIMIT} value={opts.maxWidth || ""} onChange={(e) => set("maxWidth", Number(e.target.value))} />
                  </label>
                  <label className="num">
                    <span>Max height</span>
                    <input type="number" inputMode="numeric" min={1} max={NO_LIMIT} value={opts.maxHeight || ""} onChange={(e) => set("maxHeight", Number(e.target.value))} />
                  </label>
                </>
              )}
              {opts.resize === "exact" && (
                <>
                  <label className="num">
                    <span>Width</span>
                    <input type="number" inputMode="numeric" min={1} max={NO_LIMIT} value={opts.width || ""} onChange={(e) => set("width", Number(e.target.value))} />
                  </label>
                  <label className="num">
                    <span>Height</span>
                    <input type="number" inputMode="numeric" min={1} max={NO_LIMIT} value={opts.height || ""} onChange={(e) => set("height", Number(e.target.value))} />
                  </label>
                  <label className="num">
                    <span>Fit</span>
                    <select value={opts.fit} onChange={(e) => set("fit", e.target.value as FitChoice)}>
                      <option value="cover">Crop (cover)</option>
                      <option value="contain">Pad (contain)</option>
                      <option value="fill">Stretch (fill)</option>
                    </select>
                  </label>
                </>
              )}
              {opts.resize === "none" && <p className="hint">Width and height stay the same.</p>}
            </div>
          </div>

          <div className="opt opt-grid">
            <label className="num">
              <span>Format</span>
              <select value={opts.format} onChange={(e) => set("format", e.target.value as FormatChoice)}>
                <option value="keep">Keep original</option>
                <option value="webp">WebP</option>
                <option value="jpeg">JPEG</option>
                <option value="png">PNG</option>
              </select>
            </label>
            <label className="num">
              <span>
                Target size <small>(KB, optional)</small>
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="No limit"
                value={opts.maxKB || ""}
                onChange={(e) => set("maxKB", Math.max(0, Number(e.target.value)))}
              />
            </label>
            <label className="num quality">
              <span>
                Quality <output htmlFor={id("q")}>{qualityOff ? "lossless" : opts.quality}</output>
              </span>
              <input id={id("q")} type="range" min={10} max={100} step={1} value={opts.quality} disabled={qualityOff} onChange={(e) => set("quality", Number(e.target.value))} />
            </label>
          </div>

          <div className="opt">
            <label className="check">
              <input type="checkbox" checked={opts.removeMetadata} onChange={(e) => set("removeMetadata", e.target.checked)} />
              <span>
                <strong>Remove EXIF metadata</strong>
                <small>GPS location, date taken, camera model and serial number, software. Recommended before sharing photos.</small>
              </span>
            </label>
            {!opts.removeMetadata && <p className="hint">Metadata is kept only for JPEG output from JPEG photos; other formats are saved without it.</p>}
          </div>
        </fieldset>
      )}

      {mode === "strip" && (
        <p className="tool-note">
          Removes GPS location, dates, camera and lens details, serial numbers, software, comments, thumbnails, XMP and IPTC. The color profile and orientation are kept, and the image
          isn&apos;t re-compressed.
        </p>
      )}

      <div className="bar">
        <div className="bar-actions">
          {mode !== "view" &&
            (running ? (
              <button type="button" className="btn" onClick={cancel}>
                Cancel
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={start} disabled={items.length === 0}>
                {preset.action}
                {items.length > 0 ? ` ${items.length} ${items.length === 1 ? "image" : "images"}` : ""}
              </button>
            ))}
          {mode !== "view" && (
            <button type="button" className="btn" onClick={downloadZip} disabled={doneCount === 0 || running || zipping}>
              {zipping ? "Zipping…" : "Download all as ZIP"}
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={clearAll} disabled={items.length === 0}>
            Clear
          </button>
        </div>
        <div className="progress-line">
          {mode !== "view" && (
            <progress max={Math.max(1, progress.total)} value={progress.done} aria-label="Progress" className={progress.total ? "" : "progress-idle"} />
          )}
          <p className="status" role="status" aria-live="polite">
            {status || (mode === "view" ? "Add photos to see their metadata." : "Add images to start.")}
          </p>
        </div>
      </div>

      {items.length > 0 && (
        <ul className="results" aria-label="Images">
          {items.map((it) => (
            <ResultRow key={it.id} item={it} mode={mode} onRemove={() => removeItem(it.id)} disabled={running} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Chip({ tone, children }: { tone: "ok" | "warn" | "muted" | "bad"; children: React.ReactNode }) {
  return <span className={`chip chip-${tone}`}>{children}</span>;
}

function foundKinds(meta: ImageMetadata): string[] {
  const out: string[] = [];
  if (meta.gps) out.push("gps");
  if (meta.camera && (meta.camera.make || meta.camera.model)) out.push("camera");
  if (meta.takenAt || meta.privateData.includes("date")) out.push("date");
  for (const k of meta.privateData) if (!out.includes(k)) out.push(k);
  return out;
}

function ResultRow({ item, mode, onRemove, disabled }: { item: Item; mode: Preset["mode"]; onRemove: () => void; disabled: boolean }) {
  const [broken, setBroken] = useState(false);
  const meta = item.meta;
  const done = item.status === "done" && item.output;
  const saved = done ? percentSaved(item.file.size, item.output!.size) : 0;
  const thumb = item.outputUrl ?? item.inputUrl;
  const beforeSize = formatSize(meta?.width, meta?.height);
  const afterSize = formatSize(item.outWidth, item.outHeight);
  const display = (m: ImageMetadata | null | undefined) =>
    m && (m.orientation ?? 1) >= 5 && m.width && m.height ? formatSize(m.height, m.width) : formatSize(m?.width, m?.height);

  return (
    <li className={`row row-${item.status}`}>
      <div className="thumb">
        {broken ? (
          <span className="thumb-fallback" aria-hidden="true">
            {(item.file.name.split(".").pop() ?? "IMG").slice(0, 4).toUpperCase()}
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" width={56} height={56} loading="lazy" decoding="async" onError={() => setBroken(true)} />
        )}
      </div>
      <div className="row-main">
        <p className="row-name" title={done ? item.output!.name : item.file.name}>
          {done ? item.output!.name : item.file.name}
        </p>
        <p className="row-meta">
          {done ? (
            <>
              <span>
                {formatBytes(item.file.size)} → <strong>{formatBytes(item.output!.size)}</strong>
              </span>
              {mode === "shrink" &&
                (item.skipped ? (
                  <Chip tone="muted">Already small, kept as is</Chip>
                ) : saved > 0 ? (
                  <Chip tone="ok">−{saved}%</Chip>
                ) : saved < 0 ? (
                  <Chip tone="warn">+{-saved}%</Chip>
                ) : null)}
              {(display(meta) || afterSize) && (
                <span>
                  {display(meta) || "?"} → {afterSize || display(item.afterMeta) || "?"}
                </span>
              )}
            </>
          ) : (
            <>
              <span>{formatBytes(item.file.size)}</span>
              {beforeSize && <span>{display(meta)}</span>}
              {meta && <span>{meta.format.toUpperCase()}</span>}
            </>
          )}
        </p>
        <div className="row-chips">
          {item.status === "working" && <Chip tone="muted">Working…</Chip>}
          {item.status === "waiting" && <Chip tone="muted">Waiting</Chip>}
          {item.status === "cancelled" && <Chip tone="muted">Cancelled</Chip>}
          {item.status === "error" && <Chip tone="bad">Failed</Chip>}
          {done && item.removed && item.removed.length > 0
            ? item.removed.slice(0, 4).map((k) => (
                <Chip key={k} tone="ok">
                  {shortLabel(k)} removed
                </Chip>
              ))
            : null}
          {done && item.removed?.length === 0 && meta?.hasPrivateData && <Chip tone="warn">Metadata kept</Chip>}
          {done && !meta?.hasPrivateData && <Chip tone="muted">No private metadata</Chip>}
          {!done &&
            item.status !== "error" &&
            meta &&
            mode !== "view" &&
            (meta.hasPrivateData ? (
              foundKinds(meta)
                .slice(0, 4)
                .map((k) => (
                  <Chip key={k} tone="warn">
                    {k === "gps" ? "GPS location found" : `${shortLabel(k)} found`}
                  </Chip>
                ))
            ) : (
              <Chip tone="muted">No private metadata</Chip>
            ))}
        </div>
        {item.error && <p className="row-error">{item.error}</p>}
        {mode === "view" && meta !== undefined && <MetadataTable meta={meta} />}
      </div>
      <div className="row-actions">
        {done && (
          <a className="btn btn-small btn-primary" href={item.outputUrl} download={item.output!.name} aria-label={`Download ${item.output!.name}`}>
            Download
          </a>
        )}
        <button type="button" className="btn btn-small btn-ghost" onClick={onRemove} disabled={disabled} aria-label={`Remove ${item.file.name} from the list`}>
          ✕
        </button>
      </div>
    </li>
  );
}

function MetadataTable({ meta }: { meta: ImageMetadata | null }) {
  if (!meta) return <p className="row-error">No metadata could be read from this file.</p>;
  const rows: [string, React.ReactNode][] = [];
  const cam = meta.camera;
  rows.push(["Format", `${meta.format.toUpperCase()} (${meta.mimeType})`]);
  if (meta.width && meta.height) rows.push(["Dimensions", `${meta.width} × ${meta.height} px`]);
  if (meta.orientation && meta.orientation !== 1) rows.push(["Orientation", `${meta.orientation} (rotated or flipped when shown)`]);
  if (meta.gps) {
    const { latitude, longitude, altitude } = meta.gps;
    rows.push([
      "GPS location",
      <span key="gps">
        {latitude.toFixed(6)}, {longitude.toFixed(6)}
        {altitude !== undefined ? ` · ${Math.round(altitude)} m` : ""} ·{" "}
        <a href={osmLink(latitude, longitude)} target="_blank" rel="noopener noreferrer">
          Open in OpenStreetMap
        </a>
      </span>,
    ]);
  }
  if (meta.takenAt) rows.push(["Date taken", meta.takenAt.toLocaleString()]);
  if (cam?.make || cam?.model) rows.push(["Camera", [cam.make, cam.model].filter(Boolean).join(" ")]);
  if (cam?.lens) rows.push(["Lens", cam.lens]);
  if (cam?.serial) rows.push(["Serial number", cam.serial]);
  if (meta.software) rows.push(["Software", meta.software]);
  if (meta.author) rows.push(["Author", meta.author]);
  if (meta.copyright) rows.push(["Copyright", meta.copyright]);
  if (meta.comment) rows.push(["Comment", meta.comment]);
  rows.push(["Private data", meta.privateData.length ? meta.privateData.map(privateLabel).join(", ") : "None found"]);
  if (meta.segments.length)
    rows.push([
      "Metadata blocks",
      meta.segments.map((s) => `${s.kind.toUpperCase()} (${s.name.trim()}, ${formatBytes(s.size)})`).join(", "),
    ]);

  return (
    <dl className="meta">
      {rows.map(([k, v]) => (
        <div key={k} className={k === "GPS location" ? "meta-gps" : undefined}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
