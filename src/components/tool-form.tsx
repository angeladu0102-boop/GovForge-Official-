"use client";
// The add/edit form. Flow on Save:
// 1. Check required fields in the browser (instant feedback, nothing sent).
// 2. Send JSON to the API (POST to add, PATCH to edit).
// 3. Read the status code: 201/200 success, 400 field problems, 409 duplicate, 401 signed out.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { DATA_TYPES, STATUS_LABELS, TOOL_STATUSES, toFieldErrors, toolInputSchema, type FieldErrors, type ToolInput } from "@/lib/tools";

type Props =
  | { mode: "create"; initial?: undefined; toolId?: undefined }
  | { mode: "edit"; initial: ToolInput; toolId: string };

const EMPTY: ToolInput = { name: "", vendor: "", purpose: "", team: "", dataTypes: [], status: "approved", need: "" };

// Decision 018: a plain-language hint for each status, shown under the choice.
const STATUS_HINTS: Record<(typeof TOOL_STATUSES)[number], string> = {
  approved: "Reviewed and allowed for this purpose.",
  in_use_unapproved: "People already use it, but nobody has approved it yet. Logging it here is not a penalty.",
  requested: "Someone has asked to use it. Not in use yet.",
};

export function ToolForm({ mode, initial, toolId }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<ToolInput>(initial ?? EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [duplicateId, setDuplicateId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // B1: Next.js (cacheComponents) hides pages instead of removing them, so a form keeps
  // what was typed. This cleanup runs when the page is hidden: "Add tool" always reopens blank.
  useLayoutEffect(() => {
    if (mode !== "create") return;
    return () => {
      setValues(EMPTY);
      setErrors({});
      setFormError(null);
      setDuplicateId(null);
      setSaving(false);
    };
  }, [mode]);

  function set<K extends keyof ToolInput>(key: K, value: ToolInput[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function toggleDataType(type: (typeof DATA_TYPES)[number]) {
    const has = values.dataTypes.includes(type);
    set("dataTypes", has ? values.dataTypes.filter((t) => t !== type) : [...values.dataTypes, type]);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return; // ignore double-clicks
    setFormError(null);
    setDuplicateId(null);

    const check = toolInputSchema.safeParse(values);
    if (!check.success) {
      setErrors(toFieldErrors(check.error));
      return; // nothing is sent, nothing is saved
    }

    setSaving(true);
    try {
      const res = await fetch(mode === "create" ? "/api/tools" : `/api/tools/${toolId}`, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(check.data),
      });
      const json = await res.json().catch(() => ({}));

      if (res.status === 201 || res.status === 200) {
        router.push(mode === "create" ? "/?added=1" : `/tools/${toolId}?saved=1`);
        router.refresh();
        return;
      }
      if (res.status === 400 && json.fieldErrors) setErrors(json.fieldErrors);
      else if (res.status === 409) {
        setFormError(json.error ?? "That name is already in the register");
        setDuplicateId(json.existingId ?? null);
      } else if (res.status === 401) router.push("/login");
      else setFormError(json.error ?? "Something went wrong. Your input is kept; try again.");
    } catch {
      setFormError("Couldn't reach the server. Your input is kept; try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <Field label="Tool name" required error={errors.name}>
        <input className="field" aria-invalid={!!errors.name || undefined} value={values.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. ChatGPT Team" />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Vendor" error={errors.vendor}>
          <input className="field" aria-invalid={!!errors.vendor || undefined} value={values.vendor} onChange={(e) => set("vendor", e.target.value)} placeholder="e.g. OpenAI" />
        </Field>
        <Field label="Team" error={errors.team}>
          <input className="field" aria-invalid={!!errors.team || undefined} value={values.team} onChange={(e) => set("team", e.target.value)} placeholder="e.g. Marketing" />
        </Field>
      </div>

      <Field label="Purpose" required error={errors.purpose} hint="What do people use it for? Don't paste client names or sensitive details.">
        <textarea className="field min-h-28 resize-y" aria-invalid={!!errors.purpose || undefined} value={values.purpose} onChange={(e) => set("purpose", e.target.value)} />
      </Field>

      <fieldset>
        <legend className="label">
          Data that goes into it <span className="text-risk-high">*</span>
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {DATA_TYPES.map((type) => {
            const on = values.dataTypes.includes(type);
            return (
              <label key={type} className={`chip ${on ? "chip-on" : ""} ${errors.dataTypes && !on ? "chip-invalid" : ""}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggleDataType(type)} />
                <span aria-hidden className="chip-box">{on ? "✓" : ""}</span>
                {type}
              </label>
            );
          })}
        </div>
        {errors.dataTypes && <p className="field-error mt-2">{errors.dataTypes}</p>}
      </fieldset>

      <fieldset>
        <legend className="label">Status</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {TOOL_STATUSES.map((status) => {
            const on = values.status === status;
            return (
              <label key={status} className={`chip ${on ? "chip-on" : ""}`}>
                <input type="radio" name="status" className="sr-only" checked={on} onChange={() => set("status", status)} />
                <span aria-hidden className="chip-box rounded-full">{on ? "●" : ""}</span>
                {STATUS_LABELS[status]}
              </label>
            );
          })}
        </div>
        <p className="hint mt-2">{STATUS_HINTS[values.status]}</p>
      </fieldset>

      <Field label="Need it meets" error={errors.need} hint="In the words of the people who use it, e.g. &quot;take call notes without typing&quot;.">
        <input className="field" aria-invalid={!!errors.need || undefined} value={values.need} onChange={(e) => set("need", e.target.value)} />
      </Field>

      {formError && (
        <p role="alert" className="callout-error">
          {formError}
          {duplicateId && (
            <> · <Link href={`/tools/${duplicateId}`} className="font-medium underline underline-offset-4">Open it</Link></>
          )}
        </p>
      )}

      <div className="flex items-center gap-2 border-t border-line pt-6">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving && <span className="spinner" aria-hidden />}
          {saving ? "Saving…" : mode === "create" ? "Save tool" : "Save changes"}
        </button>
        <Link href={mode === "create" ? "/" : `/tools/${toolId}`} className="btn-ghost">Cancel</Link>
      </div>
    </form>
  );
}

function Field({ label, required, error, hint, children }: {
  label: string; required?: boolean; error?: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="label">
        {label} {required && <span className="text-risk-high">*</span>}
      </span>
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}
