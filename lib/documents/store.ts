/**
 * lib/documents/store.ts — report_documents access (migration 0035). Every read
 * is defensive: before the migration is applied the table does not exist, and
 * each caller then behaves exactly as it did before this feature.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isDocumentType,
  type DocumentExplanationData,
  type DocumentType,
} from "@/lib/documents/types";

/** Is the report_documents table there? False on any error. */
export async function documentsAvailable(supabase: SupabaseClient): Promise<boolean> {
  try {
    const { error } = await supabase.from("report_documents").select("report_id").limit(1);
    return !error;
  } catch {
    return false;
  }
}

/** report_id → doc_type for those of `ids` that are explained documents. */
export async function loadDocumentTypes(
  supabase: SupabaseClient,
  ids: string[],
): Promise<Map<string, DocumentType>> {
  const out = new Map<string, DocumentType>();
  if (!ids.length) return out;
  try {
    const { data, error } = await supabase
      .from("report_documents")
      .select("report_id, doc_type")
      .in("report_id", ids);
    if (error) return out;
    for (const r of (data ?? []) as Array<{ report_id: string; doc_type: string }>) {
      if (isDocumentType(r.doc_type)) out.set(r.report_id, r.doc_type);
    }
  } catch {
    /* table absent */
  }
  return out;
}

/** The stored explanation for one report, shape-checked, or null. */
export async function loadDocument(
  supabase: SupabaseClient,
  reportId: string,
): Promise<{ docType: DocumentType; explanation: DocumentExplanationData } | null> {
  try {
    const { data, error } = await supabase
      .from("report_documents")
      .select("doc_type, explanation")
      .eq("report_id", reportId)
      .maybeSingle();
    if (error || !data || !isDocumentType(data.doc_type)) return null;
    const e = (data.explanation ?? {}) as Partial<DocumentExplanationData>;
    const a = <T,>(v: T[] | undefined): T[] => (Array.isArray(v) ? v : []);
    return {
      docType: data.doc_type,
      explanation: {
        summary: a(e.summary),
        keyFindings: a(e.keyFindings),
        terms: a(e.terms),
        medicines: a(e.medicines),
        followUp: a(e.followUp),
        questions: a(e.questions),
      },
    };
  } catch {
    return null;
  }
}

/** Replace this report's explanation. Throws so the pipeline can fail cleanly. */
export async function storeDocument(
  supabase: SupabaseClient,
  reportId: string,
  docType: DocumentType,
  explanation: DocumentExplanationData,
): Promise<void> {
  await supabase.from("report_documents").delete().eq("report_id", reportId);
  const { error } = await supabase
    .from("report_documents")
    .insert({ report_id: reportId, doc_type: docType, explanation });
  if (error) throw new Error(`store_document_failed:${error.message}`);
}
