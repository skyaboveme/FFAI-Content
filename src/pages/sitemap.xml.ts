import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { COUNTIES } from '../data/counties';
import { COLLECTORS } from '../data/collectors';
import { SITUATIONS } from '../data/situations';
import { allCityCollectorPairs, resultsForCountyCollector } from '../lib/local';

/**
 * Sitemap. Excludes the noindex city x collector pages (same gate as the page itself:
 * SITE.programmaticIndexThreshold firm-documented results in the county for that collector).
 */
export const GET: APIRoute = () => {
  const paths = new Set<string>([
    '/', '/signup', '/sued', '/sued/deadline-calculator', '/sued/situations', '/judgment', '/california',
    '/collectors', '/answers', '/answers/glossary', '/firm', '/agents',
    '/es', '/es/registro', '/es/respuestas', '/es/glosario', '/es/condados', '/es/situaciones',
  ]);

  for (const c of COLLECTORS) paths.add(`/collectors/${c.slug}`);
  for (const s of SITUATIONS) {
    paths.add(`/sued/situations/${s.slug}`);
    paths.add(`/es/situaciones/${s.slug}`);
  }
  for (const county of COUNTIES) {
    paths.add(`/california/${county.slug}`);
    paths.add(`/es/condados/${county.slug}`);
    for (const city of county.cities) paths.add(`/california/${county.slug}/${city.slug}`);
  }
  for (const { county, city, ranked } of allCityCollectorPairs()) {
    const n = resultsForCountyCollector(county, ranked.collector).length;
    if (n >= SITE.programmaticIndexThreshold) {
      paths.add(`/california/${county.slug}/${city.slug}/${ranked.collector.slug}`);
    }
  }

  const lastmod = new Date().toISOString().slice(0, 10);
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    [...paths].sort().map((p) => `  <url><loc>${SITE.url}${p === '/' ? '' : p}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n') +
    `\n</urlset>\n`;

  return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
