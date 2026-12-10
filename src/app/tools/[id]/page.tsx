import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { AssessmentPanel } from "@/components/assessment-panel";
import { LocalDate } from "@/components/local-date";
import { StatusTag } from "@/components/status-tag";
import { ToolForm } from "@/components/tool-form";
import { isOutOfDate } from "@/lib/assessment";
import { getCurrentAssessment } from "@/lib/assessments-db";
import { getCurrentMember } from "@/lib/auth";
import { getTool } from "@/lib/tools-db";
import type { ToolInput } from "@/lib/tools";

export default function ToolPage(props: PageProps<"/tools/[id]">) {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="page-main">
        <div className="max-w-3xl">
          <Link href="/" className="back-link"><span aria-hidden>←</span> Register</Link>
          <Suspense fallback={<div className="skeleton mt-4 h-64" />}>
            <ToolDetail {...props} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

async function ToolDetail({ params, searchParams }: PageProps<"/tools/[id]">) {
  const member = await getCurrentMember();
  if (!member) return null;
  const { id } = await params;
  const { saved } = await searchParams;
  const tool = await getTool(id);
  if (!tool) notFound(); // also covers another organization's tool
  const assessment = await getCurrentAssessment(tool.id);
  const outOfDate = assessment ? isOutOfDate(tool, assessment.inputsSnapshot) : false; // [D2]

  const initial: ToolInput = {
    name: tool.name,
    vendor: tool.vendor ?? "",
    purpose: tool.purpose,
    team: tool.team ?? "",
    dataTypes: tool.dataTypes as ToolInput["dataTypes"],
    status: tool.status,
    need: tool.need ?? "",
  };

  return (
    <>
      <h1 className="page-title mt-4 break-words">{tool.name}</h1>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-1.5"><dt className="text-ink-3">Status</dt><dd><StatusTag status={tool.status} /></dd></div>
        <div className="flex gap-1.5"><dt className="text-ink-3">Owner</dt><dd className="text-ink">{tool.ownerName}</dd></div>
        <div className="flex gap-1.5"><dt className="text-ink-3">Added</dt><dd className="text-ink"><LocalDate iso={tool.createdAt} /></dd></div>
        <div className="flex gap-1.5"><dt className="text-ink-3">Last updated</dt><dd className="text-ink"><LocalDate iso={tool.updatedAt} withTime /></dd></div>
      </dl>
      {tool.need && (
        <p className="mt-3 text-sm text-ink-2"><span className="text-ink-3">Need it meets:</span> {tool.need}</p>
      )}
      {saved && <p className="callout-success mt-6">Changes saved.</p>}
      <AssessmentPanel key={assessment?.id ?? "none"} toolId={tool.id} initial={assessment} outOfDate={outOfDate} />
      <section aria-labelledby="edit" className="mt-12 border-t border-line pt-8">
        <h2 id="edit" className="section-title scroll-mt-6">Edit details</h2>
        <div className="mt-6"><ToolForm mode="edit" initial={initial} toolId={tool.id} /></div>
      </section>
    </>
  );
}
