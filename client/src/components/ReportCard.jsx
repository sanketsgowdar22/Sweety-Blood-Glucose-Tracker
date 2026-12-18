import { formatDateRange } from '../utils/dates.js';

export default function ReportCard({ title, report }) {
  const hasReadings = report && report.count > 0;

  return (
    <section className="card report-card">
      <div className="report-header">
        <h2>{title}</h2>
        {report && (
          <p className="muted report-range">{formatDateRange(report.from, report.to)}</p>
        )}
      </div>

      {!hasReadings ? (
        <p className="empty-state">
          No readings for this period yet. Add a reading to see your report.
        </p>
      ) : (
        <>
          <dl className="stats-grid">
            <div className="stat-box">
              <dt>Highest</dt>
              <dd>{report.highest} mg/dl</dd>
            </div>
            <div className="stat-box">
              <dt>Lowest</dt>
              <dd>{report.lowest} mg/dl</dd>
            </div>
            <div className="stat-box">
              <dt>Average</dt>
              <dd>{report.average} mg/dl</dd>
            </div>
            <div className="stat-box">
              <dt>Readings</dt>
              <dd>{report.count}</dd>
            </div>
          </dl>

          {Array.isArray(report.readings) && report.readings.length > 0 && (
            <div className="daily-breakdown">
              <h3>Day breakdown</h3>
              <ul className="reading-list">
                {report.readings.map((item) => (
                  <li key={item.id} className="reading-row reading-row-compact">
                    <span className="reading-slot">{item.slotLabel}</span>
                    <strong>{item.value} mg/dl</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
