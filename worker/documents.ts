import type { Env } from './types';

// Keep each D1 row comfortably below Cloudflare D1's 1 MB row/statement limit.
const BASE64_CHUNK_CHARS = 384 * 1024;
const MAX_EMAIL_ATTACHMENTS = 3;
const MAX_TOTAL_ATTACHMENT_BYTES = 12 * 1024 * 1024;

let docTablesReady = false;

export interface LeadDocumentMeta {
  id: string;
  lead_id: string | null;
  session_id: string | null;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  chunk_count: number;
  document_type: string | null;
  extracted_summary: string | null;
  created_at: string;
}

export interface EmailAttachmentPayload {
  id: string;
  filename: string;
  content: string; // raw base64 (no data: prefix)
  content_type: string;
  sizeBytes: number;
}

export async function ensureDocumentTables(env: Env): Promise<void> {
  if (docTablesReady || !env.DB) return;
  try {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS lead_documents (
        id TEXT PRIMARY KEY,
        lead_id TEXT,
        session_id TEXT,
        file_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        chunk_count INTEGER NOT NULL DEFAULT 1,
        document_type TEXT,
        extracted_summary TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ).run();

    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS lead_document_chunks (
        doc_id TEXT NOT NULL,
        chunk_index INTEGER NOT NULL,
        data TEXT NOT NULL,
        PRIMARY KEY (doc_id, chunk_index)
      )`
    ).run();

    await env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_lead_documents_lead ON lead_documents(lead_id, created_at DESC)`
    ).run();
    await env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_lead_documents_session ON lead_documents(session_id, created_at DESC)`
    ).run();

    docTablesReady = true;
  } catch (err) {
    console.error(JSON.stringify({ event: 'lead_documents_init_error', error: String(err) }));
  }
}

export function sanitizeDocumentFileName(rawName: string | undefined, mimeType: string): string {
  const defaultExt =
    mimeType === 'application/pdf'
      ? 'pdf'
      : mimeType === 'image/png'
        ? 'png'
        : mimeType === 'image/webp'
          ? 'webp'
          : 'jpg';
  const cleaned = String(rawName || '')
    .trim()
    .replace(/[^\w.\-() ]+/g, '_')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_.]+|[-_.]+$/g, '')
    .slice(0, 80);

  if (!cleaned) {
    return `court-document.${defaultExt}`;
  }
  if (/\.[a-z0-9]{2,5}$/i.test(cleaned)) {
    return cleaned;
  }
  return `${cleaned}.${defaultExt}`;
}

export function estimateBase64Bytes(base64Data: string): number {
  const clean = base64Data.replace(/\s+/g, '');
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

export async function saveLeadDocument(
  env: Env,
  params: {
    leadId?: string | null;
    sessionId?: string | null;
    fileName?: string;
    mimeType: string;
    base64Data: string;
    documentType?: string;
    extractedSummary?: string;
  }
): Promise<LeadDocumentMeta | null> {
  if (!env.DB) return null;
  await ensureDocumentTables(env);

  const cleanBase64 = params.base64Data.replace(/\s+/g, '');
  if (!cleanBase64) return null;

  const id = crypto.randomUUID();
  const safeFileName = sanitizeDocumentFileName(params.fileName, params.mimeType);
  const sizeBytes = estimateBase64Bytes(cleanBase64);

  const chunks: string[] = [];
  for (let offset = 0; offset < cleanBase64.length; offset += BASE64_CHUNK_CHARS) {
    chunks.push(cleanBase64.slice(offset, offset + BASE64_CHUNK_CHARS));
  }

  try {
    await env.DB.prepare(
      `INSERT INTO lead_documents (
        id, lead_id, session_id, file_name, mime_type, size_bytes, chunk_count, document_type, extracted_summary
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        params.leadId || null,
        params.sessionId || null,
        safeFileName,
        params.mimeType,
        sizeBytes,
        chunks.length,
        params.documentType ? params.documentType.slice(0, 120) : null,
        params.extractedSummary ? params.extractedSummary.slice(0, 800) : null
      )
      .run();

    for (let i = 0; i < chunks.length; i++) {
      await env.DB.prepare(
        `INSERT INTO lead_document_chunks (doc_id, chunk_index, data) VALUES (?, ?, ?)`
      )
        .bind(id, i, chunks[i])
        .run();
    }

    return {
      id,
      lead_id: params.leadId || null,
      session_id: params.sessionId || null,
      file_name: safeFileName,
      mime_type: params.mimeType,
      size_bytes: sizeBytes,
      chunk_count: chunks.length,
      document_type: params.documentType ? params.documentType.slice(0, 120) : null,
      extracted_summary: params.extractedSummary ? params.extractedSummary.slice(0, 800) : null,
      created_at: new Date().toISOString(),
    };
  } catch (err) {
    console.error(JSON.stringify({ event: 'save_lead_document_error', error: String(err) }));
    return null;
  }
}

export async function linkSessionDocumentsToLead(
  env: Env,
  sessionId: string | null | undefined,
  leadId: string
): Promise<number> {
  if (!env.DB || !sessionId || !leadId) return 0;
  await ensureDocumentTables(env);
  try {
    const res = await env.DB.prepare(
      `UPDATE lead_documents
       SET lead_id = ?
       WHERE session_id = ? AND (lead_id IS NULL OR lead_id = '')`
    )
      .bind(leadId, sessionId)
      .run();
    return Number((res.meta as Record<string, unknown> | undefined)?.changes || 0);
  } catch (err) {
    console.error(JSON.stringify({ event: 'link_session_documents_error', error: String(err) }));
    return 0;
  }
}

export async function listLeadDocumentsMeta(env: Env, leadId: string): Promise<LeadDocumentMeta[]> {
  if (!env.DB || !leadId) return [];
  await ensureDocumentTables(env);
  try {
    const res = await env.DB.prepare(
      `SELECT id, lead_id, session_id, file_name, mime_type, size_bytes, chunk_count, document_type, extracted_summary, created_at
       FROM lead_documents
       WHERE lead_id = ?
       ORDER BY created_at DESC
       LIMIT 10`
    )
      .bind(leadId)
      .all<LeadDocumentMeta>();
    return res.results ?? [];
  } catch (err) {
    console.error(JSON.stringify({ event: 'list_lead_documents_error', error: String(err) }));
    return [];
  }
}

export async function listDocumentsMetaByLeadIds(
  env: Env,
  leadIds: string[]
): Promise<Record<string, LeadDocumentMeta[]>> {
  const grouped: Record<string, LeadDocumentMeta[]> = {};
  if (!env.DB || leadIds.length === 0) return grouped;
  await ensureDocumentTables(env);
  try {
    const res = await env.DB.prepare(
      `SELECT id, lead_id, session_id, file_name, mime_type, size_bytes, chunk_count, document_type, extracted_summary, created_at
       FROM lead_documents
       WHERE lead_id IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 500`
    ).all<LeadDocumentMeta>();
    const allowed = new Set(leadIds);
    for (const row of res.results ?? []) {
      if (!row.lead_id || !allowed.has(row.lead_id)) continue;
      if (!grouped[row.lead_id]) grouped[row.lead_id] = [];
      grouped[row.lead_id].push(row);
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'list_all_lead_documents_error', error: String(err) }));
  }
  return grouped;
}

export async function loadDocumentBase64(env: Env, docId: string): Promise<{
  meta: LeadDocumentMeta;
  base64Data: string;
} | null> {
  if (!env.DB || !docId) return null;
  await ensureDocumentTables(env);
  try {
    const meta = await env.DB.prepare(
      `SELECT id, lead_id, session_id, file_name, mime_type, size_bytes, chunk_count, document_type, extracted_summary, created_at
       FROM lead_documents
       WHERE id = ?`
    )
      .bind(docId)
      .first<LeadDocumentMeta>();
    if (!meta) return null;

    const chunkRows = await env.DB.prepare(
      `SELECT data FROM lead_document_chunks WHERE doc_id = ? ORDER BY chunk_index ASC`
    )
      .bind(docId)
      .all<{ data: string }>();

    const base64Data = (chunkRows.results ?? []).map((r) => r.data).join('');
    if (!base64Data) return null;
    return { meta, base64Data };
  } catch (err) {
    console.error(JSON.stringify({ event: 'load_document_base64_error', docId, error: String(err) }));
    return null;
  }
}

export async function loadLeadEmailAttachments(
  env: Env,
  leadId: string
): Promise<EmailAttachmentPayload[]> {
  const metas = await listLeadDocumentsMeta(env, leadId);
  if (metas.length === 0) return [];

  const attachments: EmailAttachmentPayload[] = [];
  let totalBytes = 0;

  for (const meta of metas.slice(0, MAX_EMAIL_ATTACHMENTS)) {
    if (totalBytes + meta.size_bytes > MAX_TOTAL_ATTACHMENT_BYTES) continue;
    const loaded = await loadDocumentBase64(env, meta.id);
    if (!loaded) continue;
    attachments.push({
      id: meta.id,
      filename: meta.file_name,
      content: loaded.base64Data,
      content_type: meta.mime_type,
      sizeBytes: meta.size_bytes,
    });
    totalBytes += meta.size_bytes;
  }
  return attachments;
}

export async function deleteLeadDocuments(env: Env, leadId: string): Promise<void> {
  if (!env.DB || !leadId) return;
  await ensureDocumentTables(env);
  try {
    const metas = await listLeadDocumentsMeta(env, leadId);
    for (const m of metas) {
      await env.DB.prepare('DELETE FROM lead_document_chunks WHERE doc_id = ?').bind(m.id).run();
    }
    await env.DB.prepare('DELETE FROM lead_documents WHERE lead_id = ?').bind(leadId).run();
  } catch (err) {
    console.error(JSON.stringify({ event: 'delete_lead_documents_error', leadId, error: String(err) }));
  }
}

export function decodeBase64ToBytes(base64Data: string): Uint8Array {
  const bin = atob(base64Data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}
