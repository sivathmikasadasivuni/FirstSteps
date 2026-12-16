export default function ConfidenceBar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100);
  const tone = pct >= 80 ? "good" : pct >= 50 ? "mid" : "low";
  return (
    <div className="meter" role="img" aria-label={`${label} ${pct}%`}>
      <div className="meter-head">
        <span>{label}</span>
        <strong>{pct}%</strong>
      </div>
      <div className="meter-track">
        <div className={`meter-fill meter-${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
