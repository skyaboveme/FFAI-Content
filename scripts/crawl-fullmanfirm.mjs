#!/usr/bin/env node
/**
 * Crawls https://www.fullmanfirm.com/ (sitemaps + homepage links) and writes
 * cleaned page records to knowledge/fullmanfirm-pages.json for RAG indexing.
 */
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://www.fullmanfirm.com';
const OUT_PATH = path.resolve(process.cwd(), 'knowledge/fullmanfirm-pages.json');
const MAX_PAGES = 160;
const CONCURRENCY = 6;
const USER_AGENT = 'FullmanFirmKnowledgeCrawler/1.0 (+https://ffai-content.adam-263.workers.dev)';

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xml,text/xml;q=0.9,*/*;q=0.8' },
    });
    if (!res.ok) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('html') && !ct.includes('xml') && !ct.includes('text')) return null;
    return { url: res.url, text: await res.text(), contentType: ct };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractLocs(xml) {
  const locs = [];
  const re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let m;
  while ((m = re.exec(xml)) !== null) {
    locs.push(m[1].trim());
  }
  return locs;
}

function normalizeUrl(raw) {
  try {
    const u = new URL(raw, ORIGIN);
    if (!['fullmanfirm.com', 'www.fullmanfirm.com'].includes(u.hostname.toLowerCase())) return null;
    u.hash = '';
    u.search = '';
    if (/\.(jpg|jpeg|png|gif|webp|svg|pdf|zip|mp4|mp3|css|js|ico|xml|woff2?)$/i.test(u.pathname)) return null;
    if (/\/(wp-json|wp-admin|wp-content|feed|author|tag|page\/\d+)\b/i.test(u.pathname)) return null;
    return u.toString().replace(/\/$/, '') || ORIGIN;
  } catch {
    return null;
  }
}

function decodeEntities(str) {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&#8217;|&#8216;/gi, "'")
    .replace(/&#8220;|&#8221;/gi, '"')
    .replace(/&#8211;|&ndash;/gi, '-')
    .replace(/&#8212;|&mdash;/gi, ' - ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function extractPageContent(url, html) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = decodeEntities((titleMatch?.[1] || '').replace(/\s+/g, ' ').trim());

  const metaMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i) ||
    html.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["'][^>]*>/i);
  const metaDescription = decodeEntities((metaMatch?.[1] || '').replace(/\s+/g, ' ').trim());

  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1 = decodeEntities((h1Match?.[1] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

  // Extract internal links from HTML (especially nav/service links)
  const links = new Set();
  const linkRe = /href=["']([^"']+)["']/gi;
  let lm;
  while ((lm = linkRe.exec(html)) !== null) {
    const norm = normalizeUrl(lm[1]);
    if (norm) links.add(norm);
  }

  // Prefer <main> or <article> if present; strip nav/header/footer/scripts/styles
  let body = html;
  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) || html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  if (mainMatch && mainMatch[1].length > 400) {
    body = mainMatch[1];
  } else {
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (bodyMatch) body = bodyMatch[1];
  }

  body = body
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|iframe|form|nav|footer|header)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(h1|h2|h3|h4|h5|h6|p|li|tr|div|section|br)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  const text = decodeEntities(body)
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 25)
    .filter((line, idx, arr) => arr.indexOf(line) === idx)
    .join('\n');

  const pathname = new URL(url).pathname;
  const isCorePage = pathname === '/' || pathname.split('/').filter(Boolean).length <= 2;

  return {
    url,
    pathname,
    title,
    h1,
    metaDescription,
    isCorePage,
    text,
    links: Array.from(links),
  };
}

async function discoverUrls() {
  const discovered = new Map(); // url -> priority (1=high, 2=medium, 3=blog)
  const add = (raw, prio) => {
    const norm = normalizeUrl(raw);
    if (!norm) return;
    if (!discovered.has(norm) || discovered.get(norm) > prio) {
      discovered.set(norm, prio);
    }
  };

  add(ORIGIN, 1);

  // 1. Check homepage links first (navigation + service links are highest priority)
  const homeRes = await fetchText(ORIGIN);
  if (homeRes) {
    const homeParsed = extractPageContent(homeRes.url, homeRes.text);
    for (const l of homeParsed.links) {
      const segs = new URL(l).pathname.split('/').filter(Boolean);
      add(l, segs.length <= 2 ? 1 : 2);
    }
  }

  // 2. Check standard sitemaps
  const sitemapCandidates = [
    `${ORIGIN}/sitemap_index.xml`,
    `${ORIGIN}/sitemap.xml`,
    `${ORIGIN}/wp-sitemap.xml`,
    `${ORIGIN}/page-sitemap.xml`,
    `${ORIGIN}/post-sitemap.xml`,
  ];

  const childSitemaps = new Set();
  for (const smUrl of sitemapCandidates) {
    const res = await fetchText(smUrl);
    if (!res) continue;
    const locs = extractLocs(res.text);
    for (const loc of locs) {
      if (loc.endsWith('.xml')) {
        childSitemaps.add(loc);
      } else {
        const prio = /page-sitemap/.test(smUrl) ? 1 : 2;
        add(loc, prio);
      }
    }
  }

  for (const childSm of childSitemaps) {
    const res = await fetchText(childSm);
    if (!res) continue;
    const isPageMap = /page|service|practice|attorney|faq/i.test(childSm);
    const locs = extractLocs(res.text);
    for (const loc of locs) {
      if (!loc.endsWith('.xml')) {
        add(loc, isPageMap ? 1 : 3);
      }
    }
  }

  // Sort by priority (core/service pages first), then shorter paths first
  return Array.from(discovered.entries())
    .sort((a, b) => a[1] - b[1] || a[0].length - b[0].length)
    .map(([u]) => u)
    .slice(0, MAX_PAGES);
}

async function main() {
  console.log('Discovering URLs on fullmanfirm.com...');
  const urls = await discoverUrls();
  console.log(`Discovered ${urls.length} candidate URLs.`);

  const pages = [];
  let cursor = 0;

  async function worker() {
    while (cursor < urls.length) {
      const url = urls[cursor++];
      const res = await fetchText(url);
      if (!res) continue;
      const parsed = extractPageContent(res.url, res.text);
      if (parsed.text.length < 120) continue;
      pages.push({
        url: parsed.url,
        pathname: parsed.pathname,
        title: parsed.title,
        h1: parsed.h1,
        metaDescription: parsed.metaDescription,
        isCorePage: parsed.isCorePage,
        text: parsed.text.slice(0, 14000),
      });
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  // Deduplicate by final canonical URL
  const dedup = new Map();
  for (const p of pages) {
    const key = p.url.replace(/\/$/, '');
    if (!dedup.has(key)) dedup.set(key, p);
  }
  const finalPages = Array.from(dedup.values()).sort((a, b) => a.pathname.localeCompare(b.pathname));

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(
    OUT_PATH,
    JSON.stringify(
      {
        crawledAt: new Date().toISOString(),
        origin: ORIGIN,
        pageCount: finalPages.length,
        pages: finalPages,
      },
      null,
      2
    )
  );

  console.log(`Saved ${finalPages.length} pages to ${OUT_PATH}`);
  console.log('\nCore pages discovered:');
  for (const p of finalPages.filter((x) => x.isCorePage).slice(0, 60)) {
    console.log(`  - ${p.pathname} | ${p.h1 || p.title}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
