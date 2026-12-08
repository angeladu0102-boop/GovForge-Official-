import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { ToolForm } from "@/components/tool-form";

export const metadata = { title: "Add a tool · GovForge" };

export default function NewToolPage() {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="page-main">
        <div className="max-w-2xl">
          <Link href="/" className="back-link"><span aria-hidden>←</span> Register</Link>
          <h1 className="page-title mt-4">Add an AI tool</h1>
          <p className="mt-2 text-sm text-ink-3">Fields marked * are required. Saving never depends on the AI.</p>
          <div className="mt-8"><ToolForm mode="create" /></div>
        </div>
      </main>
    </div>
  );
}
