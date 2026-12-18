export default function RangeBar({ lowest, highest, average }) {
  const span = highest - lowest;
  // Guard against division by zero when all readings in the period are equal (or count === 1).
  const rawPos = span === 0 ? 50 : ((average - lowest) / span) * 100;
  const pos = Math.min(100, Math.max(0, rawPos));
  const displayAverage = Number(average).toFixed(1);

  return (
    <figure
      className="range-bar"
      aria-label={`Lowest ${lowest}, average ${displayAverage}, highest ${highest} mg/dl`}
    >
      <div className="range-track" aria-hidden="true">
        <span className="range-end range-end-low" />
        <span className="range-marker" style={{ left: `${pos}%` }} />
        <span className="range-end range-end-high" />
      </div>
      <figcaption className="range-caption num">
        <span>Lowest {lowest}</span>
        <span>Average {displayAverage}</span>
        <span>Highest {highest}</span>
      </figcaption>
    </figure>
  );
}
