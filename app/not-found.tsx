import Link from "next/link";

export default function NotFound() {
  return (
    <article className="prose">
      <h1>Page not found</h1>
      <p>
        That page doesn&apos;t exist. Try the <Link href="/">image compressor</Link>.
      </p>
    </article>
  );
}
