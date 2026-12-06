// JSON-LD node builders (schema.org) for local, glossary and legal-service pages.
import { SITE } from '../data/site';
import type { Courthouse, County } from '../data/counties';
import type { GlossaryTerm } from '../data/glossary';

function parseAddress(address: string) {
  // "111 N. Hill Street, Los Angeles, CA 90012"
  const [street, city, rest] = address.split(',').map((s) => s.trim());
  const [region, zip] = (rest || '').split(' ');
  return {
    '@type': 'PostalAddress',
    streetAddress: street,
    addressLocality: city,
    addressRegion: region,
    postalCode: zip,
    addressCountry: 'US',
  };
}

export function courthouseNode(ch: Courthouse, county: County) {
  return {
    '@type': 'Courthouse',
    name: `${ch.name} (${county.formalCourtName})`,
    address: parseAddress(ch.address),
    url: county.courtWebsite,
    description: ch.role,
  };
}

/** County-scoped LegalService (schema.org/LegalService) tied back to the main organization. */
export function countyLegalServiceNode(county: County, pageUrl: string) {
  return {
    '@type': 'LegalService',
    '@id': `${pageUrl}#legalservice`,
    name: `${SITE.firmName} \u2014 ${county.name} Debt Lawsuit Defense`,
    serviceType: 'Consumer debt collection lawsuit defense',
    url: pageUrl,
    telephone: '+1-877-227-2872',
    parentOrganization: { '@id': `${SITE.url}/#organization` },
    areaServed: { '@type': 'AdministrativeArea', name: `${county.name}, CA` },
  };
}

export function definedTermSetNode(terms: GlossaryTerm[], pageUrl: string, lang: 'en' | 'es') {
  return {
    '@type': 'DefinedTermSet',
    '@id': `${pageUrl}#glossary`,
    name: lang === 'es' ? 'Glosario de defensa de deudas en California' : 'California Debt Defense Glossary',
    inLanguage: lang === 'es' ? 'es-US' : 'en-US',
    url: pageUrl,
    hasDefinedTerm: terms.map((t) => ({
      '@type': 'DefinedTerm',
      '@id': `${pageUrl}#${t.slug}`,
      name: lang === 'es' ? t.termEs : t.term,
      description: lang === 'es' ? t.definitionEs : t.definition,
      inDefinedTermSet: `${pageUrl}#glossary`,
    })),
  };
}
