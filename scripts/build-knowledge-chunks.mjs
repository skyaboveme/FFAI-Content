#!/usr/bin/env node
/**
 * Chunks internal firm documents (knowledge/*.md) and crawled fullmanfirm.com pages
 * (knowledge/fullmanfirm-pages.json) into clean RAG chunks -> knowledge/chunks.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const KB_DIR = path.join(ROOT, 'knowledge');
const OUT_FILE = path.join(KB_DIR, 'chunks.json');

const SKIP_PATH_RE =
  /^\/(privacy-policy|disclaimer|site\.webmanifest|update-payment-information|afs-pay-by-phone|seoj-pay-by-phone|payment-method|success-|all-pages|purpose-of-this-page|half-hour-consultation-sign-up)/i;

const CORE_SERVICE_PATH_RE =
  /^\/($|about-us|services\/|business-debt-lawsuit|california-bank-levy-attorney|california-debt-relief|case-studies|considering-bankruptcy|consumer-protection-lawyer|consumer-relief|contact|debt-lawyer-near-me|half-hour-consultation|improper-service-lack-of-notice|judgment-settlement|medical-debt|results|reviews|sale-of-dwelling|service-areas|sued-by-a-debt-collector|sued-for-credit-card-debt|team\/|wage-garnishment|zombie-judgment-liens|acuerdo-de-deuda|alivio-al-consumidor|aviso-de-renovacion-de-juicio|te-demanda-un-cobrador)/i;

function makeId(prefix, key) {
  const hash = crypto.createHash('sha1').update(key).digest('hex').slice(0, 14);
  return `${prefix}_${hash}`;
}

function splitTextToChunks(text, maxChars = 1150, overlap = 160) {
  const clean = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const paragraphs = clean.split(/\n\n+/);
  const chunks = [];
  let buf = '';

  for (const para of paragraphs) {
    const p = para.trim();
    if (!p) continue;
    if (buf.length + p.length + 2 <= maxChars) {
      buf = buf ? `${buf}\n\n${p}` : p;
      continue;
    }
    if (buf) {
      chunks.push(buf);
      const tail = buf.slice(-overlap).trim();
      buf = tail ? `${tail}\n\n${p}` : p;
    } else {
      // Single very long paragraph: split on sentences
      let start = 0;
      while (start < p.length) {
        const slice = p.slice(start, start + maxChars);
        chunks.push(slice.trim());
        start += Math.max(200, maxChars - overlap);
      }
      buf = '';
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks;
}

function chunkMarkdownDoc(filePath, sourceName, docTitle, priority = 1) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const sections = raw.split(/\n(?=##\s+|###\s+)/);
  const out = [];
  let currentH2 = docTitle;

  for (const sec of sections) {
    const trimmed = sec.trim();
    if (trimmed.length < 40) continue;
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)/);
    const heading = headingMatch ? headingMatch[2].trim() : currentH2;
    if (headingMatch && headingMatch[1] === '##') currentH2 = heading;
    const sectionLabel = heading === currentH2 ? heading : `${currentH2} > ${heading}`;

    const parts = splitTextToChunks(trimmed, 1250, 140);
    parts.forEach((part, idx) => {
      out.push({
        id: makeId('doc', `${sourceName}:${sectionLabel}:${idx}`),
        source_type: 'firm_doc',
        source_name: sourceName,
        source_url: '',
        title: docTitle,
        section: sectionLabel,
        priority,
        content: `[Firm Policy - ${docTitle} | ${sectionLabel}]\n${part}`,
      });
    });
  }
  return out;
}

function chunkCrawledPages(jsonPath) {
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const out = [];

  for (const page of data.pages || []) {
    const pathname = page.pathname || '/';
    if (SKIP_PATH_RE.test(pathname)) continue;
    if (!page.text || page.text.length < 180) continue;

    const isCore = CORE_SERVICE_PATH_RE.test(pathname);
    const priority = isCore ? 2 : 3;
    const title = (page.h1 || page.title || pathname).replace(/\s*[-|]\s*The Fullman Firm.*$/i, '').trim();
    const maxLen = isCore ? 6000 : 2800; // Keep core service pages richer, collector pages concise
    const trimmedText = page.text.slice(0, maxLen);
    const parts = splitTextToChunks(trimmedText, 1100, 120);

    parts.forEach((part, idx) => {
      out.push({
        id: makeId('web', `${pathname}:${idx}`),
        source_type: 'fullmanfirm_web',
        source_name: 'fullmanfirm.com',
        source_url: page.url,
        title,
        section: pathname,
        priority,
        content: `[fullmanfirm.com ${pathname} | ${title}]\n${part}`,
      });
    });
  }

  return out;
}

function main() {
  const chunks = [];

  const kbMd = path.join(KB_DIR, 'sales-bot-knowledge-base.md');
  if (fs.existsSync(kbMd)) {
    chunks.push(...chunkMarkdownDoc(kbMd, 'sales-bot-knowledge-base.md', 'The Fullman Firm Sales Bot Knowledge Base', 1));
  }

  const closerMd = path.join(KB_DIR, 'closer-playbook-and-objections.md');
  if (fs.existsSync(closerMd)) {
    chunks.push(
      ...chunkMarkdownDoc(closerMd, 'closer-playbook-and-objections.md', 'The Fullman Firm Closer Playbook & Objection Bank', 1)
    );
  }

  const feesPlaybookMd = path.join(KB_DIR, 'collectiondefense-and-fees-playbook.md');
  if (fs.existsSync(feesPlaybookMd)) {
    chunks.push(
      ...chunkMarkdownDoc(
        feesPlaybookMd,
        'collectiondefense-and-fees-playbook.md',
        'The Fullman Firm Fee, Savings Bonus, California & CollectionDefense.com Playbook',
        1
      )
    );
  }

  const crawledJson = path.join(KB_DIR, 'fullmanfirm-pages.json');
  if (fs.existsSync(crawledJson)) {
    chunks.push(...chunkCrawledPages(crawledJson));
  }

  // Note: sales-intake-script.md is already incorporated (with owner overrides) inside Section 15 of
  // sales-bot-knowledge-base.md so we avoid indexing the superseded Ext. 735 passage!

  const firmDocsCount = chunks.filter((c) => c.source_type === 'firm_doc').length;
  const coreWebCount = chunks.filter((c) => c.source_type === 'fullmanfirm_web' && c.priority === 2).length;
  const otherWebCount = chunks.filter((c) => c.source_type === 'fullmanfirm_web' && c.priority === 3).length;

  fs.writeFileSync(
    OUT_FILE,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        totalChunks: chunks.length,
        firmDocsCount,
        coreWebCount,
        otherWebCount,
        chunks,
      },
      null,
      2
    )
  );

  console.log(
    `Built ${chunks.length} total RAG chunks (firm_doc=${firmDocsCount}, core_web=${coreWebCount}, collector_web=${otherWebCount}) -> ${OUT_FILE}`
  );
}

main();
