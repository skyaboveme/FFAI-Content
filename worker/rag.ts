import type { Env } from './types';
import seedBundle from '../knowledge/chunks.json' with { type: 'json' };

export interface KnowledgeChunk {
  id: string;
  source_type: 'firm_doc' | 'fullmanfirm_web' | string;
  source_name: string;
  source_url: string;
  title: string;
  section: string;
  priority: number;
  content: string;
}

export interface KnowledgeHit {
  id: string;
  source_type: string;
  source_name: string;
  source_url: string;
  title: string;
  section: string;
  priority: number;
  content: string;
  score: number;
}

const EMBED_MODEL = '@cf/baai/bge-base-en-v1.5';
const SEED_CHUNKS: KnowledgeChunk[] = Array.isArray((seedBundle as { chunks?: KnowledgeChunk[] }).chunks)
  ? ((seedBundle as { chunks: KnowledgeChunk[] }).chunks as KnowledgeChunk[])
  : [];

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'have', 'what', 'when', 'where', 'your', 'you',
  'are', 'was', 'were', 'will', 'can', 'how', 'does', 'did', 'about', 'they', 'them', 'their', 'just',
  'into', 'over', 'more', 'less', 'than', 'some', 'very', 'much', 'help', 'need', 'want', 'know', 'like',
  'que', 'para', 'con', 'por', 'una', 'unos', 'las', 'los', 'del', 'como', 'pero', 'esta', 'este',
]);

function tokenize(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9$]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function normalizeForMatch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function buildFtsQuery(query: string): string {
  const terms = tokenize(query)
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter((t) => t.length >= 2)
    .slice(0, 8);
  if (!terms.length) return '';
  return terms.map((t) => `"${t}"*`).join(' OR ');
}

function lexicalScoreSeedChunks(query: string, topK: number): KnowledgeHit[] {
  const qTokens = tokenize(query);
  if (!qTokens.length) return [];
  const lowerQuery = query.toLowerCase();

  const scored: KnowledgeHit[] = [];
  for (const c of SEED_CHUNKS) {
    const hay = normalizeForMatch(`${c.title} ${c.section} ${c.content}`);
    const titleSec = normalizeForMatch(`${c.title} ${c.section}`);
    let score = 0;
    for (const tok of qTokens) {
      if (hay.includes(tok)) {
        score += 1;
        if (titleSec.includes(tok)) {
          score += 1.5;
        }
      }
    }
    // Exact acronym / phrase boosts
    if (/\b(csd|coe|afs|anjs|ands|m2v|m2vr)\b/i.test(lowerQuery)) {
      const acMatch = lowerQuery.match(/\b(csd|coe|afs|anjs|ands|m2v|m2vr)\b/i);
      if (acMatch && hay.includes(acMatch[1].toLowerCase())) score += 4;
    }
    if (score > 0) {
      const priorityBoost = c.priority === 1 ? 1.55 : c.priority === 2 ? 1.15 : 1.0;
      scored.push({ ...c, score: score * priorityBoost });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}

async function embedTexts(env: Env, texts: string[]): Promise<number[][] | null> {
  try {
    const res = (await env.AI.run(EMBED_MODEL, { text: texts })) as { data?: number[][] };
    if (res && Array.isArray(res.data) && res.data.length === texts.length) {
      return res.data;
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'rag_embed_error', error: String(err) }));
  }
  return null;
}

export async function upsertKnowledgeChunks(
  env: Env,
  chunks: KnowledgeChunk[],
  options?: { clearFirst?: boolean }
): Promise<{ upsertedD1: number; upsertedVectorize: number }> {
  if (options?.clearFirst) {
    await env.DB.prepare('DELETE FROM knowledge_chunks').run();
    await env.DB.prepare('DELETE FROM knowledge_chunks_fts').run();
  }

  let upsertedD1 = 0;
  let upsertedVectorize = 0;

  // Write to D1 in small batches
  for (const c of chunks) {
    await env.DB.prepare(
      `INSERT OR REPLACE INTO knowledge_chunks
        (id, source_type, source_name, source_url, title, section, priority, content, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    )
      .bind(c.id, c.source_type, c.source_name, c.source_url || '', c.title, c.section || '', c.priority ?? 2, c.content)
      .run();

    await env.DB.prepare('DELETE FROM knowledge_chunks_fts WHERE chunk_id = ?').bind(c.id).run();
    await env.DB.prepare(
      'INSERT INTO knowledge_chunks_fts (chunk_id, title, section, content) VALUES (?, ?, ?, ?)'
    )
      .bind(c.id, c.title, c.section || '', c.content)
      .run();
    upsertedD1++;
  }

  // Embed and upsert into Cloudflare Vectorize in batches of 25
  if (env.VECTORIZE) {
    const batchSize = 25;
    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      const vectors = await embedTexts(
        env,
        batch.map((b) => b.content.slice(0, 1800))
      );
      if (!vectors) continue;
      const items = batch.map((b, idx) => ({
        id: b.id,
        values: vectors[idx],
        metadata: {
          source_type: b.source_type,
          source_name: b.source_name,
          source_url: (b.source_url || '').slice(0, 220),
          title: b.title.slice(0, 160),
          section: (b.section || '').slice(0, 140),
          priority: b.priority ?? 2,
        },
      }));
      await env.VECTORIZE.upsert(items);
      upsertedVectorize += items.length;
    }
  }

  return { upsertedD1, upsertedVectorize };
}

/**
 * Progressively indexes bundled knowledge/chunks.json into D1 + Vectorize.
 * Safe to invoke from cron or POST /api/admin/knowledge/reindex without exceeding CPU/subrequest limits.
 */
export async function syncBundledKnowledgeBatch(
  env: Env,
  batchSize = 40
): Promise<{ totalBundled: number; indexedSoFar: number; newlyIndexed: number; done: boolean }> {
  const existingRows = await env.DB.prepare('SELECT id FROM knowledge_chunks').all<{ id: string }>();
  const existingSet = new Set((existingRows.results || []).map((r) => r.id));
  const missing = SEED_CHUNKS.filter((c) => !existingSet.has(c.id));

  if (!missing.length) {
    return {
      totalBundled: SEED_CHUNKS.length,
      indexedSoFar: existingSet.size,
      newlyIndexed: 0,
      done: true,
    };
  }

  const slice = missing.slice(0, batchSize);
  const res = await upsertKnowledgeChunks(env, slice);
  return {
    totalBundled: SEED_CHUNKS.length,
    indexedSoFar: existingSet.size + res.upsertedD1,
    newlyIndexed: res.upsertedD1,
    done: existingSet.size + res.upsertedD1 >= SEED_CHUNKS.length,
  };
}

export async function getKnowledgeStats(env: Env): Promise<{
  totalBundled: number;
  totalInD1: number;
  bySource: Array<{ source_type: string; priority: number; count: number }>;
}> {
  const rows = await env.DB.prepare(
    'SELECT source_type, priority, COUNT(*) AS count FROM knowledge_chunks GROUP BY source_type, priority ORDER BY priority ASC'
  ).all<{ source_type: string; priority: number; count: number }>();
  const bySource = rows.results || [];
  const totalInD1 = bySource.reduce((acc, r) => acc + Number(r.count || 0), 0);
  return {
    totalBundled: SEED_CHUNKS.length,
    totalInD1,
    bySource,
  };
}

/**
 * Hybrid RAG retrieval:
 * 1. Cloudflare Vectorize semantic similarity (768-dim BGE embeddings)
 * 2. D1 FTS5 full-text keyword search
 * 3. Instant in-memory bundled fallback while D1/Vectorize finishes progressive sync
 */
export async function searchKnowledge(
  env: Env,
  query: string,
  options?: { topK?: number; serviceHint?: string }
): Promise<KnowledgeHit[]> {
  const topK = options?.topK ?? 4;
  const fullQuery = [options?.serviceHint, query].filter(Boolean).join(' ').trim();
  if (!fullQuery) return [];

  const rrfScores = new Map<string, number>();
  const chunkMap = new Map<string, KnowledgeChunk>();

  // 1. Vectorize semantic search (if bound)
  if (env.VECTORIZE) {
    try {
      const vecs = await embedTexts(env, [fullQuery.slice(0, 1200)]);
      if (vecs && vecs[0]) {
        const vRes = await env.VECTORIZE.query(vecs[0], { topK: 8, returnMetadata: 'all' });
        const matches = vRes?.matches || [];
        if (matches.length > 0) {
          const ids = matches.map((m) => m.id);
          const placeholders = ids.map(() => '?').join(',');
          const d1Rows = await env.DB.prepare(
            `SELECT id, source_type, source_name, source_url, title, section, priority, content
             FROM knowledge_chunks WHERE id IN (${placeholders})`
          )
            .bind(...ids)
            .all<KnowledgeChunk>();
          for (const row of d1Rows.results || []) {
            chunkMap.set(row.id, row);
          }
          matches.forEach((m, rank) => {
            if (m.score < 0.45) return;
            const boost = Number(m.metadata?.priority) === 1 ? 1.45 : Number(m.metadata?.priority) === 2 ? 1.15 : 1.0;
            rrfScores.set(m.id, (rrfScores.get(m.id) || 0) + (1 / (30 + rank)) * boost);
          });
        }
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'rag_vectorize_query_error', error: String(err) }));
    }
  }

  // 2. D1 FTS5 keyword search
  try {
    const ftsQuery = buildFtsQuery(fullQuery);
    if (ftsQuery) {
      const ftsRows = await env.DB.prepare(
        `SELECT kc.id, kc.source_type, kc.source_name, kc.source_url, kc.title, kc.section, kc.priority, kc.content
         FROM knowledge_chunks_fts f
         JOIN knowledge_chunks kc ON kc.id = f.chunk_id
         WHERE knowledge_chunks_fts MATCH ?
         ORDER BY bm25(knowledge_chunks_fts) ASC
         LIMIT 8`
      )
        .bind(ftsQuery)
        .all<KnowledgeChunk>();
      (ftsRows.results || []).forEach((row, rank) => {
        chunkMap.set(row.id, row);
        const boost = row.priority === 1 ? 1.45 : row.priority === 2 ? 1.15 : 1.0;
        rrfScores.set(row.id, (rrfScores.get(row.id) || 0) + (1 / (35 + rank)) * boost);
      });
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'rag_fts_query_error', error: String(err) }));
  }

  // 3. Always blend instant in-memory lexical matches from bundled chunks.json
  //    so newly deployed playbook/KB scenarios rank immediately even while D1/Vectorize hydrates.
  const seedHits = lexicalScoreSeedChunks(fullQuery, topK + 2);
  seedHits.forEach((h, rank) => {
    if (!chunkMap.has(h.id)) {
      chunkMap.set(h.id, h);
    }
    const boost = h.priority === 1 ? 1.5 : h.priority === 2 ? 1.15 : 1.0;
    rrfScores.set(h.id, (rrfScores.get(h.id) || 0) + (1 / (32 + rank)) * boost);
  });

  return Array.from(rrfScores.entries())
    .map(([id, score]) => {
      const c = chunkMap.get(id);
      if (!c) return null;
      return { ...c, score };
    })
    .filter((x): x is KnowledgeHit => Boolean(x))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export function formatRagContextForPrompt(hits: KnowledgeHit[], maxTotalChars = 3600): string {
  if (!hits.length) return '';
  const lines: string[] = ['## Retrieved Firm Knowledge (fullmanfirm.com & Sales Bot Knowledge Base — authoritative):'];
  let used = 0;
  for (const h of hits) {
    const snippet = h.content.slice(0, 950).trim();
    if (used + snippet.length > maxTotalChars) break;
    lines.push(`- ${snippet}`);
    used += snippet.length;
  }
  return lines.join('\n');
}
