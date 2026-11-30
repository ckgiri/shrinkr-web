"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Says whether this browser can open HEIC. Only WebKit (Safari, and every browser on iPhone and
 * iPad) decodes HEIC today. The server renders the neutral text; the box keeps its size.
 */
export function HeicNote() {
  const [support, setSupport] = useState<"unknown" | "yes" | "no">("unknown");
  useEffect(() => {
    const ua = navigator.userAgent;
    const webkitOnly = /AppleWebKit/.test(ua) && !/Chrome\/|Chromium|Edg\/|OPR\/|Android|Firefox\//.test(ua);
    setSupport(webkitOnly ? "yes" : "no");
  }, []);

  return (
    <div className={`notice${support === "no" ? " notice-warn" : ""}`} role="note">
      {support === "yes" ? (
        <p>
          <strong>Your browser can open HEIC photos.</strong> Add them below to convert them to JPG.
        </p>
      ) : support === "no" ? (
        <p>
          <strong>This browser can&apos;t open HEIC photos.</strong> Only Safari can today. Open this page in Safari on a Mac, iPhone or iPad, or change your iPhone camera to
          &quot;Most Compatible&quot; to take JPG photos. You can still <Link href="/remove-exif">remove the metadata</Link> from HEIC files in any browser.
        </p>
      ) : (
        <p>
          <strong>HEIC works in Safari.</strong> Converting HEIC needs a browser that can open it: Safari on a Mac, iPhone or iPad.
        </p>
      )}
    </div>
  );
}
