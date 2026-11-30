import type { Metadata } from "next";
import { ToolPage } from "@/components/ToolPage";
import { HOME } from "@/lib/tools";

export const metadata: Metadata = {
  title: { absolute: HOME.title },
  description: HOME.description,
  alternates: { canonical: "/" },
  openGraph: { title: HOME.title, description: HOME.description, url: "/" },
};

export default function Home() {
  return <ToolPage tool={HOME} />;
}
