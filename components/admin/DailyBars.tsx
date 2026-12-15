/** Single-series daily bar chart (one hue, no legend), with per-bar hover titles and a table view. */
export default function DailyBars({ data, label, unit }: { data: { day: string; value: number }[]; label: string; unit: string }) {
  const W = 640, H = 180, pad = { l: 36, r: 8, t: 12, b: 24 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / nice) * nice;
  const bw = (W - pad.l - pad.r) / data.length;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  return (
    <figure className="chart">
      <figcaption className="kicker">{label}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: ${data.map((d) => `${d.day} ${d.value}`).join(", ")}`}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={W - pad.r} y1={y(top * f)} y2={y(top * f)} stroke="var(--line)" strokeWidth="1" />
            <text x={pad.l - 6} y={y(top * f) + 4} textAnchor="end" className="chart-axis">{Math.round(top * f).toLocaleString("en-US")}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.l + i * bw + 1;
          const w = Math.max(2, bw - 2);
          const h = H - pad.b - y(d.value);
          return (
            <g key={d.day} className="chart-bar">
              <rect x={x - 1} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent"><title>{`${d.day}: ${d.value.toLocaleString("en-US")} ${unit}`}</title></rect>
              {d.value > 0 && <path d={`M${x},${H - pad.b} v${-Math.max(0, h - 4)} q0,-4 4,-4 h${w - 8} q4,0 4,4 v${Math.max(0, h - 4)} z`} fill="var(--accent)" pointerEvents="none" />}
              {(i % 2 === data.length % 2 || data.length < 10) && <text x={x + w / 2} y={H - 8} textAnchor="middle" className="chart-axis">{d.day.slice(5)}</text>}
            </g>
          );
        })}
      </svg>
      <details><summary className="hud dim">Table view</summary>
        <table className="table"><tbody>{data.map((d) => <tr key={d.day}><td>{d.day}</td><td className="num tabnum">{d.value.toLocaleString("en-US")}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}
