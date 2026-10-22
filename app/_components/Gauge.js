import styles from "./auth.module.css";

const CX = 120;
const CY = 124;
const R = 100;
const TICKS = 40;
const LABELS = ["Y1", "Y2", "Y3", "Y4", "Y5"];

// half-dial graduated by program year, the needle swings from Y5 down to Y1 => "pass it down"
export default function Gauge() {
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => {
    const angle = Math.PI - (i / TICKS) * Math.PI;
    const major = i % 10 === 0;
    const inner = R - (major ? 14 : 7);
    return {
      key: i,
      major,
      x1: CX + inner * Math.cos(angle),
      y1: CY - inner * Math.sin(angle),
      x2: CX + R * Math.cos(angle),
      y2: CY - R * Math.sin(angle),
    };
  });

  const labels = LABELS.map((text, i) => {
    const angle = Math.PI - (i / (LABELS.length - 1)) * Math.PI;
    return {
      text,
      x: CX + (R - 28) * Math.cos(angle),
      y: CY - (R - 28) * Math.sin(angle) + 3,
    };
  });

  return (
    <svg className={styles.gauge} viewBox="0 0 240 140" role="img" aria-label="A dial marked by program year, its needle swinging from fifth year down to first">
      {ticks.map((t) => (
        <line
          key={t.key}
          className={t.major ? styles.gaugeTickMajor : styles.gaugeTick}
          x1={t.x1.toFixed(2)}
          y1={t.y1.toFixed(2)}
          x2={t.x2.toFixed(2)}
          y2={t.y2.toFixed(2)}
        />
      ))}
      {labels.map((l) => (
        <text key={l.text} className={styles.gaugeLabel} x={l.x.toFixed(2)} y={l.y.toFixed(2)} textAnchor="middle">
          {l.text}
        </text>
      ))}
      <line className={styles.needle} x1={CX} y1={CY} x2={CX} y2={CY - R + 18} />
      <circle className={styles.hub} cx={CX} cy={CY} r="4" />
    </svg>
  );
}
