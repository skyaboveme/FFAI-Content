import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { COUNTIES } from '../data/counties';
import { COLLECTORS } from '../data/collectors';
import { SITUATIONS } from '../data/situations';
import { FIRM_SERVICES } from '../data/services';
import { SERVICES_ES } from '../data/services.es';
import { COURT_FORMS } from '../data/forms';
import { COMPARISONS } from '../data/comparisons';
import { allCityCollectorPairs, resultsForCountyCollector } from '../lib/local';

const TOP_ES_COLLECTOR_SLUGS = [
  'midland-credit-management',
  'portfolio-recovery-associates',
  'lvnv-funding',
  'hunt-and-henriques',
  'mandarich-law-group',
  'zwicker-and-associates',
  'cavalry-spv-i',
  'capital-one',
  'citibank',
  'gurstel-law-firm',
  'suttell-and-hammer',
  'winn-law-group',
];

/**
 * Sitemap covering all public EN & ES hubs, services, collectors, situations,
 * county/city court guides, and indexable city x collector pages.
 */
export const GET: APIRoute = () => {
  const paths = new Set<string>([
    '/', '/signup', '/services', '/sued', '/sued/deadline-calculator', '/sued/situations', '/judgment', '/california',
    '/collectors', '/forms', '/tools', '/tools/wage-garnishment-calculator', '/tools/statute-of-limitations-checker', '/tools/bank-levy-exemption-checker',
    '/compare', '/answers', '/answers/glossary', '/firm', '/agents',
    '/es', '/es/registro', '/es/servicios', '/es/cobradores', '/es/respuestas', '/es/glosario', '/es/condados', '/es/situaciones',
  ]);

  for (const svc of FIRM_SERVICES) paths.add(`/services/${svc.slug}`);
  for (const svcEs of SERVICES_ES) paths.add(`/es/servicios/${svcEs.slug}`);
  for (const c of COLLECTORS) paths.add(`/collectors/${c.slug}`);
  for (const f of COURT_FORMS) paths.add(`/forms/${f.slug}`);
  for (const cmp of COMPARISONS) paths.add(`/compare/${cmp.slug}`);
  for (const slug of TOP_ES_COLLECTOR_SLUGS) paths.add(`/es/cobradores/${slug}`);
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
