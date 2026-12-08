/** Match / fit score pill. Tone shifts with the score so strong matches stand out at a glance. */
export default function ScoreBadge({ value, label }: { value: number; label?: string }) {
  const tone = value >= 60 ? "score-high" : value >= 30 ? "score-mid" : "score-low";
  return <span className={`score ${tone}`} title={label ? `${label} ${value} / 100` : `${value} / 100`}>{label ? `${label} ${value}` : value}</span>;
}
