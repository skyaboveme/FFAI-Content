// Derived local-data helpers shared by the county, city and city x collector pages.
import { COLLECTORS, type CollectorProfile } from '../data/collectors';
import { CASE_RESULTS, type CaseResult } from '../data/results';
import { COUNTIES, civilCourthouse, type County, type CountyCity } from '../data/counties';

export type Lang = 'en' | 'es';

export const countyPath = (c: County, lang: Lang = 'en') =>
  lang === 'es' ? `/es/condados/${c.slug}` : `/california/${c.slug}`;
export const cityPath = (c: County, city: CountyCity) => `/california/${c.slug}/${city.slug}`;
export const cityCollectorPath = (c: County, city: CountyCity, col: CollectorProfile) =>
  `/california/${c.slug}/${city.slug}/${col.slug}`;

/** Firm-documented results in this county's Superior Court. */
export function resultsForCounty(county: County): CaseResult[] {
  return CASE_RESULTS.filter((r) => r.countyCourt === county.dataName);
}

export function resultsForCountyCollector(county: County, collector: CollectorProfile): CaseResult[] {
  return resultsForCounty(county).filter((r) => r.collectorSlug === collector.slug);
}

export interface RankedCollector {
  collector: CollectorProfile;
  /** True when the collector's profile names this county's court explicitly. */
  explicit: boolean;
  results: CaseResult[];
  score: number;
}

const STATEWIDE = 'Statewide Superior Courts';

/** Collectors with a documented presence in the county, ranked by local evidence. */
export function collectorsForCounty(county: County, limit = 4): RankedCollector[] {
  const ranked: RankedCollector[] = [];
  for (const collector of COLLECTORS) {
    const explicit = collector.californiaCourts.includes(county.dataName);
    const statewide = collector.californiaCourts.includes(STATEWIDE);
    if (!explicit && !statewide) continue;
    const results = resultsForCountyCollector(county, collector);
    ranked.push({ collector, explicit, results, score: results.length * 10 + (explicit ? 1 : 0) });
  }
  ranked.sort((a, b) => b.score - a.score || a.collector.name.localeCompare(b.collector.name));
  return ranked.slice(0, limit);
}

export interface Pair {
  county: County;
  city: CountyCity;
  ranked: RankedCollector;
}

/** Every city x collector combination that gets a page. */
export function allCityCollectorPairs(): Pair[] {
  const pairs: Pair[] = [];
  for (const county of COUNTIES) {
    const ranked = collectorsForCounty(county);
    for (const city of county.cities) {
      for (const r of ranked) pairs.push({ county, city, ranked: r });
    }
  }
  return pairs;
}

export function shortName(collector: CollectorProfile): string {
  // "Midland Credit Management (MCM / Encore Capital)" -> "Midland Credit Management"
  return collector.name.split('(')[0].split(',')[0].split(' / ')[0].trim();
}

export { civilCourthouse };
