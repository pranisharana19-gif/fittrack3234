type Point = { date: string; value: number };
const W = 600; const H = 220; const LEFT = 46; const RIGHT = 14; const TOP = 16; const BOTTOM = 30;
export function formatDay(date: string, long = false) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y ?? 0, (m ?? 1) - 1, d ?? 1).toLocaleDateString(undefined, long ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
}
/** A small line chart drawn with plain SVG. Points are spaced by their real dates. */
export function TrendChart({ series, label, unit }: { series: Point[]; label: string; unit: string }) {
  const first = series[0]; const last = series.at(-1);
  if (!first || !last || series.length < 2) return <p className="chart-empty">Add {series.length ? 'one more entry' : 'two entries'} with a {label.toLowerCase()} value to see your trend.</p>;
  const values = series.map(p => p.value);
  let min = Math.min(...values); let max = Math.max(...values);
  if (min === max) { min -= 1; max += 1; }
  const start = Date.parse(first.date); const span = Date.parse(last.date) - start || 1;
  const x = (p: Point) => LEFT + ((Date.parse(p.date) - start) / span) * (W - LEFT - RIGHT);
  const y = (value: number) => TOP + (1 - (value - min) / (max - min)) * (H - TOP - BOTTOM);
  const ticks = [max, (max + min) / 2, min];
  return <svg className="trend-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} from ${formatDay(first.date)} to ${formatDay(last.date)}: ${first.value} to ${last.value} ${unit}`}>
    {ticks.map(t => <g key={t}><line x1={LEFT} x2={W - RIGHT} y1={y(t)} y2={y(t)} className="chart-grid" /><text x={LEFT - 8} y={y(t) + 4} textAnchor="end">{Math.round(t * 10) / 10}</text></g>)}
    <polyline className="chart-line" points={series.map(p => `${x(p)},${y(p.value)}`).join(' ')} />
    {series.map(p => <circle key={p.date} cx={x(p)} cy={y(p.value)} r={4} className="chart-dot"><title>{`${formatDay(p.date)}: ${p.value} ${unit}`}</title></circle>)}
    <text x={LEFT} y={H - 8}>{formatDay(first.date)}</text><text x={W - RIGHT} y={H - 8} textAnchor="end">{formatDay(last.date)}</text>
  </svg>;
}
