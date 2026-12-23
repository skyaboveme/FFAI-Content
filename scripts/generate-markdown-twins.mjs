#!/usr/bin/env node
/**
 * Post-build generator for plain-text Markdown twins (.md) of every public page in ./dist.
 * Keeps AI crawlers, RAG pipelines, and MCP clients fast with zero HTML bloat.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const SITE_URL = 'https://fullmanfirm.ai';

const SKIP_PREFIXES = ['/admin'];

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  bull: '•',
  middot: '·',
  sect: '§',
  copy: '©',
  reg: '®',
  rarr: '→',
  larr: '←',
  hellip: '…',
};

function decodeEntities(str) {
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&([a-zA-Z]+);/g, (m, name) => NAMED_ENTITIES[name] ?? m);
}

function extractTagContent(html, regex) {
  const m = html.match(regex);
  return m ? decodeEntities(m[1].trim()) : '';
}

function stripNonContentBlocks(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg|noscript|template|iframe|canvas)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<form[^>]*>[\s\S]*?<\/form>/gi, '')
    .replace(/<button[^>]*>[\s\S]*?<\/button>/gi, '');
}

function htmlToMarkdown(fragment) {
  let s = stripNonContentBlocks(fragment);

  // Convert links before stripping inline tags
  s = s.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, text) => {
    const label = decodeEntities(text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    if (!label) return '';
    if (href.startsWith('javascript:') || href === '#') return ` ${label} `;
    const fullHref = href.startsWith('/') ? `${SITE_URL}${href}` : href;
    return ` [${label}](${fullHref}) `;
  });

  // Prevent adjacent inline spans/elements from concatenating words
  s = s.replace(/<\/(span|strong|b|em|i|label)>(?=\s*<(span|strong|b|em|i|label|a)\b)/gi, '</$1> ');

  // Code blocks
  s = s.replace(/<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_, code) => {
    return `\n\n\`\`\`\n${decodeEntities(code.replace(/<[^>]+>/g, '').trim())}\n\`\`\`\n\n`;
  });
  s = s.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (_, code) => {
    const clean = decodeEntities(code.replace(/<[^>]+>/g, '').trim());
    return clean ? `\`${clean}\`` : '';
  });

  // Headings
  for (let level = 1; level <= 6; level += 1) {
    const hashes = '#'.repeat(level);
    const re = new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)<\\/h${level}>`, 'gi');
    s = s.replace(re, (_, inner) => {
      const text = decodeEntities(inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      return text ? `\n\n${hashes} ${text}\n\n` : '';
    });
  }

  // Tables (simple markdown conversion)
  s = s.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_, tableInner) => {
    const rows = [];
    const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let rMatch;
    while ((rMatch = rowRe.exec(tableInner)) !== null) {
      const cells = [];
      const cellRe = /<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi;
      let cMatch;
      while ((cMatch = cellRe.exec(rMatch[1])) !== null) {
        cells.push(
          decodeEntities(cMatch[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).replace(/\|/g, '\\|')
        );
      }
      if (cells.length) rows.push(cells);
    }
    if (!rows.length) return '';
    const colCount = Math.max(...rows.map((r) => r.length));
    const padRow = (r) => Array.from({ length: colCount }, (_, i) => r[i] ?? '');
    const header = `| ${padRow(rows[0]).join(' | ')} |`;
    const sep = `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`;
    const body = rows.slice(1).map((r) => `| ${padRow(r).join(' | ')} |`);
    return `\n\n${[header, sep, ...body].join('\n')}\n\n`;
  });

  // Strong & emphasis
  s = s.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _t, inner) => {
    const txt = inner.replace(/\s+/g, ' ').trim();
    return txt ? `**${txt}**` : '';
  });
  s = s.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _t, inner) => {
    const txt = inner.replace(/\s+/g, ' ').trim();
    return txt ? `*${txt}*` : '';
  });

  // Lists & definition lists
  s = s.replace(/<dt\b[^>]*>([\s\S]*?)<\/dt>/gi, (_, inner) => {
    const txt = decodeEntities(inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    return txt ? `\n- **${txt}**: ` : '';
  });
  s = s.replace(/<dd\b[^>]*>([\s\S]*?)<\/dd>/gi, (_, inner) => {
    const txt = decodeEntities(inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    return txt ? `${txt}\n` : '';
  });
  s = s.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => {
    const txt = decodeEntities(inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    return txt ? `\n- ${txt}` : '';
  });

  // Blockbreaks
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<hr\s*\/?>/gi, '\n\n---\n\n');
  s = s.replace(/<\/(p|div|section|article|blockquote|ul|ol|dl|header|footer|aside|details|summary)>/gi, '\n\n');

  // Strip remaining HTML tags
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s);

  // Clean whitespace & duplicate blank lines
  const lines = s
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line, idx, arr) => {
      if (line === '' && (idx === 0 || arr[idx - 1] === '')) return false;
      return true;
    });

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function extractFaqItems(html) {
  const scripts = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const faqs = [];
  for (const match of scripts) {
    try {
      const json = JSON.parse(match[1]);
      const nodes = Array.isArray(json['@graph']) ? json['@graph'] : [json];
      for (const node of nodes) {
        if (node && node['@type'] === 'FAQPage' && Array.isArray(node.mainEntity)) {
          for (const item of node.mainEntity) {
            const q = String(item?.name || '').trim();
            const a = String(item?.acceptedAnswer?.text || '').trim();
            if (q && a) faqs.push({ q, a });
          }
        }
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }
  return faqs;
}

async function walkHtmlFiles(dir, files = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_astro' || entry.name === 'images') continue;
      await walkHtmlFiles(full, files);
    } else if (entry.isFile() && entry.name === 'index.html') {
      files.push(full);
    }
  }
  return files;
}

async function main() {
  const htmlFiles = await walkHtmlFiles(DIST_DIR);
  let generated = 0;
  let skipped = 0;

  for (const filePath of htmlFiles) {
    const relDir = path.relative(DIST_DIR, path.dirname(filePath)).split(path.sep).join('/');
    const route = relDir === '' ? '/' : `/${relDir}`;

    if (SKIP_PREFIXES.some((prefix) => route === prefix || route.startsWith(`${prefix}/`))) {
      skipped += 1;
      continue;
    }

    const html = await fs.readFile(filePath, 'utf8');
    if (/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) {
      skipped += 1;
      continue;
    }

    const lang = extractTagContent(html, /<html[^>]*\blang=["']([^"']+)["']/i) || 'en';
    const title = extractTagContent(html, /<title>([\s\S]*?)<\/title>/i) || 'The Fullman Firm';
    const description =
      extractTagContent(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
      extractTagContent(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const canonical =
      extractTagContent(html, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) ||
      `${SITE_URL}${route === '/' ? '/' : route}`;

    const mainMatch = html.match(/<main\b[^>]*id=["']main-content["'][^>]*>([\s\S]*?)<\/main>/i);
    const bodyHtml = mainMatch ? mainMatch[1] : html;
    let bodyMd = htmlToMarkdown(bodyHtml);

    // Append FAQPage Q&As if not already present verbatim in body
    const faqs = extractFaqItems(html);
    if (faqs.length > 0 && !bodyMd.includes(faqs[0].q.slice(0, 40))) {
      const faqSection = [
        lang === 'es' ? '## Preguntas Frecuentes' : '## Frequently Asked Questions',
        ...faqs.map((f) => `### ${f.q}\n\n${f.a}`),
      ].join('\n\n');
      bodyMd = `${bodyMd}\n\n${faqSection}`.trim();
    }

    const safeYaml = (val) => JSON.stringify(String(val || '').replace(/\s+/g, ' ').trim());
    const frontmatter = [
      '---',
      `title: ${safeYaml(title)}`,
      `description: ${safeYaml(description)}`,
      `canonical_url: ${safeYaml(canonical)}`,
      `lang: ${safeYaml(lang)}`,
      `entity: "The Fullman Firm, P.C. (California Debt Defense Attorneys)"`,
      `phone: "+1-877-227-2872"`,
      `intake_url: "${SITE_URL}${lang === 'es' ? '/es/registro' : '/signup'}"`,
      `agent_api: "${SITE_URL}/openapi.json"`,
      `mcp_server: "${SITE_URL}/mcp"`,
      '---',
    ].join('\n');

    const footerNote =
      lang === 'es'
        ? '\n\n---\n\n*Publicidad de Abogados (Reglas de Conducta Profesional de California 7.1–7.5). Solo con fines informativos; cada caso es diferente y requiere revisión por un abogado licenciado en California. Teléfono: 877-227-2872 | https://fullmanfirm.ai/es/registro*\n'
        : '\n\n---\n\n*Attorney Advertising (California Rules of Professional Conduct 7.1–7.5). Informational only; every case is different and requires review by a licensed California attorney. Phone: 877-227-2872 | https://fullmanfirm.ai/signup*\n';

    const markdown = `${frontmatter}\n\n${bodyMd}${footerNote}`;

    const outPath =
      route === '/'
        ? path.join(DIST_DIR, 'index.md')
        : path.join(DIST_DIR, `${relDir}.md`);

    await fs.mkdir(path.dirname(outPath), { recursive: true });
    await fs.writeFile(outPath, markdown, 'utf8');
    generated += 1;
  }

  console.log(`[generate-markdown-twins] Generated ${generated} .md twins (${skipped} skipped).`);
}

main().catch((err) => {
  console.error('[generate-markdown-twins] Failed:', err);
  process.exit(1);
});
