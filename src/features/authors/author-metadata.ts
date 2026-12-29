import type { Author } from './api/types';

export const AUTHOR_FACETS = ['lifeStatus', 'eraYear'] as const;
export const AUTHOR_FACET_VARIANTS = { eraYear: 'number' } as const;

export const LIFE_STATUSES = [
  { value: 'living', label: 'Living' },
  { value: 'deceased', label: 'Deceased' },
  { value: 'unknown', label: 'Unknown' }
];

export function lifeStatus(value: boolean | null) {
  return value === true ? 'Living' : value === false ? 'Deceased' : 'Unknown';
}

function formatYear(year: number) {
  return year < 0 ? `${Math.abs(year)} BCE` : String(year);
}

export function authorEra({ eraStartYear, eraEndYear }: Author) {
  if (eraStartYear != null && eraEndYear != null) {
    return eraStartYear === eraEndYear
      ? formatYear(eraStartYear)
      : `${formatYear(eraStartYear)}–${formatYear(eraEndYear)}`;
  }
  if (eraStartYear != null) return `From ${formatYear(eraStartYear)}`;
  if (eraEndYear != null) return `Until ${formatYear(eraEndYear)}`;
  return null;
}
