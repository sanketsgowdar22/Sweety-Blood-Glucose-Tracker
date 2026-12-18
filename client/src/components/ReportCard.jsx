import { ArrowDown, ArrowUp, Check, Coffee, Moon, Sun, Sunrise } from 'lucide-react';
import { Link } from 'react-router-dom';
import { glucoseStatus } from '../constants.js';
import { formatDateRange } from '../utils/dates.js';
import RangeBar from './RangeBar.jsx';

const SLOT_ICONS = {
  MORNING_FASTING: Sunrise,
  AFTER_BREAKFAST: Coffee,
  AFTER_LUNCH: Sun,
  AFTER_DINNER: Moon,
};

const STATUS_ICONS = {
  low: ArrowDown,
  'in-range': Check,
  high: ArrowUp,
};

export default function ReportCard({ title, report, variant = 'range' }) {
  const hasReadings = Boolean(report && report.count > 0);
  const displayAverage = hasReadings ? Number(report.average).toFixed(1) : null;
  const rangeLabel = report ? formatDateRange(report.from, report.to) : '';

  return (
    <section className={`report-panel ${variant === 'main' ? 'report-panel-main' : ''}`}>
      <header className="report-header">
        <div>
          <h2>{title}</h2>
          {rangeLabel && <p className="muted report-range">{rangeLabel}</p>}
        </div>
        {hasReadings && (
          <span className="report-count num">
            {report.count} {report.count === 1 ? 'reading' : 'readings'}
          </span>
        )}
      </header>

      {!hasReadings ? (
        <div className="report-empty">
          <p className="muted">No readings for this period yet. Add a reading to see your report.</p>
          <Link to="/readings" className="btn btn-secondary btn-small">
            Add a reading
          </Link>
        </div>
      ) : (
        <>
          <div className="report-hero">
            <span className="report-average num">
              {displayAverage}
              <small> mg/dl</small>
            </span>
            <span className="report-average-label">Average</span>
          </div>

          <RangeBar lowest={report.lowest} highest={report.highest} average={report.average} />

          {Array.isArray(report.readings) && report.readings.length > 0 && (
            <div className="daily-breakdown">
              <h3>Day breakdown</h3>
              <ol className="report-readings">
                {report.readings.map((item) => {
                  const SlotIcon = SLOT_ICONS[item.slot] || Sun;
                  const status = glucoseStatus(item.value);
                  const StatusIcon = STATUS_ICONS[status.key];
                  return (
                    <li key={item.id} className="report-reading-row">
                      <span className="slot-identity">
                        <SlotIcon size={18} className="slot-icon" aria-hidden="true" />
                        <span className="slot-label">{item.slotLabel}</span>
                      </span>
                      <span className="slot-metrics">
                        <span className="report-reading-value num">
                          {item.value}
                          <small> mg/dl</small>
                        </span>
                        <span className={`chip chip-${status.key}`}>
                          <StatusIcon size={14} aria-hidden="true" />
                          <span>{status.label}</span>
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </>
      )}
    </section>
  );
}
