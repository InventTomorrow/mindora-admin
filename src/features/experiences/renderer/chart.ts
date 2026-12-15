// The app's own rules for its bar chart, so the preview shows the same bars

export function formatValue(value: number, unit: string) {
  const number = Math.abs(value).toLocaleString('en', { maximumFractionDigits: 2 });
  const sign = value < 0 ? '−' : '';
  if (!unit) return sign + number;
  if (unit === '%') return `${sign}${number}%`;
  // A currency symbol goes before the number, a word after it
  return /^[^\p{L}\d\s]$/u.test(unit) ? sign + unit + number : `${sign}${number} ${unit}`;
}

/** Start and width of each bar in percent, measured from a zero line they share. */
export function barGeometry(values: number[], unit = '') {
  const low = Math.min(0, ...values);
  const span = Math.max(unit === '%' ? 100 : 0, ...values) - low || 1;
  return values.map((value) => ({
    start: ((Math.min(0, value) - low) / span) * 100,
    width: (Math.abs(value) / span) * 100
  }));
}
