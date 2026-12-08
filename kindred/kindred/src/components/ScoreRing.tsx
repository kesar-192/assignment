export default function ScoreRing({ value, label = "Match" }: { value: number; label?: string }) {
  const score = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="score-ring" style={{ ["--v" as string]: score }} role="img" aria-label={`${label} ${score} out of 100`}>
      <span aria-hidden="true">{score}</span>
    </div>
  );
}
