import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { COUNTIES } from '../data/counties';
import { COLLECTORS } from '../data/collectors';
import { SITUATIONS } from '../data/situations';
import { FIRM_SERVICES } from '../data/services';
import { SERVICES_ES } from '../data/services.es';
import { COURT_FORMS } from '../data/forms';
import { COMPARISONS } from '../data/comparisons';
import { URGENT_GUIDES } from '../data/guides';
import { allCityCollectorPairs, resultsForCountyCollector } from '../lib/local';

const ES_FORM_SLUGS = ['sum-100', 'pld-c-010', 'wg-002', 'ej-150'];

/**
 * Sitemap covering all public EN & ES hubs, services, 51 collectors (EN + ES),
 * 10 court forms, 4 calculators, 5 comparisons, 6 urgent guides, 2026 exemptions,
 * 17 county/city court guides, and indexable city x collector pages.
 */
export const GET: APIRoute = () => {
  const paths = new Set<string>([
    '/', '/signup', '/services', '/sued', '/sued/deadline-calculator', '/sued/situations', '/judgment',
    '/california', '/california/exemptions',
    '/collectors', '/forms', '/tools',
    '/tools/wage-garnishment-calculator', '/tools/statute-of-limitations-checker', '/tools/bank-levy-exemption-checker',
    '/compare', '/guides', '/answers', '/answers/glossary', '/firm', '/agents',
    '/es', '/es/registro', '/es/servicios', '/es/cobradores', '/es/respuestas', '/es/glosario',
    '/es/condados', '/es/situaciones',
    '/es/herramientas/calculadora-embargo-salario', '/es/herramientas/verificador-prescripcion',
  ]);

  for (const svc of FIRM_SERVICES) paths.add(`/services/${svc.slug}`);
  for (const svcEs of SERVICES_ES) paths.add(`/es/servicios/${svcEs.slug}`);
  for (const c of COLLECTORS) {
    paths.add(`/collectors/${c.slug}`);
    paths.add(`/es/cobradores/${c.slug}`);
  }
  for (const f of COURT_FORMS) paths.add(`/forms/${f.slug}`);
  for (const esForm of ES_FORM_SLUGS) paths.add(`/es/formularios/${esForm}`);
  for (const cmp of COMPARISONS) paths.add(`/compare/${cmp.slug}`);
  for (const g of URGENT_GUIDES) paths.add(`/guides/${g.slug}`);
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
