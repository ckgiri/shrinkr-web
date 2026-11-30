import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ToolPage } from "@/components/ToolPage";
import { TOOLS, toolBySlug } from "@/lib/tools";

// Only the tools listed in lib/tools.ts exist; each is rendered at build time.
export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((t) => ({ tool: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ tool: string }> }): Promise<Metadata> {
  const tool = toolBySlug((await params).tool);
  if (!tool) return {};
  return {
    title: { absolute: tool.title },
    description: tool.description,
    alternates: { canonical: `/${tool.slug}` },
    openGraph: { title: tool.title, description: tool.description, url: `/${tool.slug}` },
  };
}

export default async function Page({ params }: { params: Promise<{ tool: string }> }) {
  const tool = toolBySlug((await params).tool);
  if (!tool) notFound();
  return (
    <ToolPage tool={tool}>
      {tool.slug === "image-metadata-viewer" && (
        <p className="aside">
          Found something you don&apos;t want to share? <Link href="/remove-exif">Remove the metadata</Link> without changing the image.
        </p>
      )}
      {tool.slug === "remove-exif" && (
        <p className="aside">
          Want to see the metadata first? Use the <Link href="/image-metadata-viewer">metadata viewer</Link>. To make photos smaller as well, use the{" "}
          <Link href="/compress-image">image compressor</Link>: it removes metadata too.
        </p>
      )}
    </ToolPage>
  );
}
