import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RANGE, SLOTS } from '../constants.js';
import { formatDateRange, formatDisplayDate, formatShortDay } from '../utils/dates.js';
import ErrorMessage from './ErrorMessage.jsx';

const SLOT_SHAPES = {
  MORNING_FASTING: 'circle',
  AFTER_BREAKFAST: 'square',
  AFTER_LUNCH: 'triangle',
  AFTER_DINNER: 'diamond',
};

const SLOT_CSS_VARS = {
  MORNING_FASTING: '--slot-morning',
  AFTER_BREAKFAST: '--slot-breakfast',
  AFTER_LUNCH: '--slot-lunch',
  AFTER_DINNER: '--slot-dinner',
};

/**
 * Flattens chart API points into Recharts-compatible row objects keyed by slot.
 */
export function toChartData(points) {
  if (!Array.isArray(points)) {
    return [];
  }
  return points.map((point) => ({
    date: point.date,
    ...(point.readings || {}),
  }));
}

function readThemeChartColors() {
  if (typeof window === 'undefined' || typeof getComputedStyle !== 'function') {
    return {
      MORNING_FASTING: '#3B3FB5',
      AFTER_BREAKFAST: '#0B7285',
      AFTER_LUNCH: '#9C36B5',
      AFTER_DINNER: '#5F6B7A',
      line: '#D9DEEA',
      inkSoft: '#4B5573',
      surface: '#FFFFFF',
      inRangeBg: '#E3F4EE',
      inRange: '#0F7A57',
    };
  }
  const styles = getComputedStyle(document.documentElement);
  const read = (token, fallback) => styles.getPropertyValue(token).trim() || fallback;

  return {
    MORNING_FASTING: read(SLOT_CSS_VARS.MORNING_FASTING, '#3B3FB5'),
    AFTER_BREAKFAST: read(SLOT_CSS_VARS.AFTER_BREAKFAST, '#0B7285'),
    AFTER_LUNCH: read(SLOT_CSS_VARS.AFTER_LUNCH, '#9C36B5'),
    AFTER_DINNER: read(SLOT_CSS_VARS.AFTER_DINNER, '#5F6B7A'),
    line: read('--line', '#D9DEEA'),
    inkSoft: read('--ink-soft', '#4B5573'),
    surface: read('--surface', '#FFFFFF'),
    inRangeBg: read('--in-range-bg', '#E3F4EE'),
    inRange: read('--in-range', '#0F7A57'),
  };
}

function renderMarkerShape(shape, color) {
  return function SlotDot(props) {
    const { cx, cy, value } = props;
    if (cx === undefined || cy === undefined || value === undefined || value === null) {
      return null;
    }

    if (shape === 'square') {
      return <rect x={cx - 4} y={cy - 4} width={8} height={8} fill={color} stroke="#FFFFFF" strokeWidth={1.5} />;
    }
    if (shape === 'triangle') {
      return (
        <polygon
          points={`${cx},${cy - 5} ${cx + 5},${cy + 4} ${cx - 5},${cy + 4}`}
          fill={color}
          stroke="#FFFFFF"
          strokeWidth={1.5}
        />
      );
    }
    if (shape === 'diamond') {
      return (
        <polygon
          points={`${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}`}
          fill={color}
          stroke="#FFFFFF"
          strokeWidth={1.5}
        />
      );
    }
    return <circle cx={cx} cy={cy} r={4.5} fill={color} stroke="#FFFFFF" strokeWidth={1.5} />;
  };
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-title">{formatDisplayDate(label)}</p>
      <ul className="chart-tooltip-list">
        {payload.map((entry) => (
          <li key={entry.dataKey} className="chart-tooltip-row">
            <span className="chart-tooltip-name" style={{ color: entry.color }}>
              {entry.name}
            </span>
            <strong className="num">{entry.value} mg/dl</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ReadingsChart({
  chartReport,
  range,
  onRangeChange,
  loading,
  error,
  onRetry,
}) {
  const [viewAsTable, setViewAsTable] = useState(false);
  const [colors, setColors] = useState(readThemeChartColors);

  useEffect(() => {
    setColors(readThemeChartColors());
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => setColors(readThemeChartColors());
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  const points = chartReport?.points || [];
  const data = toChartData(points);
  const rangeLabel = chartReport ? formatDateRange(chartReport.from, chartReport.to) : '';

  return (
    <section className="report-panel chart-panel">
      <header className="chart-header">
        <div>
          <h2>Glucose trends</h2>
          {rangeLabel && <p className="muted report-range">{rangeLabel}</p>}
        </div>

        <div className="chart-controls">
          <fieldset className="segmented-control">
            <legend className="visually-hidden">Chart range</legend>
            <label className={`segment-option ${range === 'month-to-date' ? 'is-active' : ''}`}>
              <input
                type="radio"
                name="chart-range"
                value="month-to-date"
                checked={range === 'month-to-date'}
                onChange={() => onRangeChange('month-to-date')}
              />
              <span>Month to date</span>
            </label>
            <label className={`segment-option ${range === 'previous-month' ? 'is-active' : ''}`}>
              <input
                type="radio"
                name="chart-range"
                value="previous-month"
                checked={range === 'previous-month'}
                onChange={() => onRangeChange('previous-month')}
              />
              <span>Previous month</span>
            </label>
          </fieldset>

          {points.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-small"
              aria-pressed={viewAsTable}
              onClick={() => setViewAsTable((prev) => !prev)}
            >
              {viewAsTable ? 'View as chart' : 'View as table'}
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="error-retry-box">
          <ErrorMessage message={error} variant="banner" />
          <button type="button" className="btn btn-secondary btn-small" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="skeleton-panel" aria-busy="true" aria-label="Loading trend chart">
          <div className="skeleton-block skeleton-chart" />
        </div>
      ) : points.length === 0 && !error ? (
        <div className="report-empty">
          <p className="muted">No readings for this period yet. Add a reading to see your report.</p>
          <Link to="/readings" className="btn btn-secondary btn-small">
            Add a reading
          </Link>
        </div>
      ) : viewAsTable ? (
        <div className="chart-table-wrap">
          <table className="chart-table">
            <caption>
              Blood glucose readings ({rangeLabel}) in mg/dl
            </caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                {SLOTS.map((slot) => (
                  <th key={slot.value} scope="col">
                    {slot.label}
                  </th>
                ))}
                <th scope="col">Average</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.date}>
                  <th scope="row">{formatDisplayDate(point.date)}</th>
                  {SLOTS.map((slot) => (
                    <td key={slot.value} className="num">
                      {point.readings?.[slot.value] ?? '—'}
                    </td>
                  ))}
                  <td className="num">{Number(point.average).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className="chart-wrapper"
          role="img"
          aria-label={`Blood glucose trend chart from ${rangeLabel} across ${points.length} ${points.length === 1 ? 'day' : 'days'}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 12, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid vertical={false} stroke={colors.line} />
              <ReferenceArea
                y1={RANGE.LOW_BELOW}
                y2={RANGE.HIGH_ABOVE}
                fill={colors.inRangeBg}
                fillOpacity={0.75}
                label={{
                  value: 'General reference range',
                  position: 'insideTopRight',
                  fill: colors.inRange,
                  fontSize: 12,
                }}
              />
              <XAxis
                dataKey="date"
                tickFormatter={formatShortDay}
                stroke={colors.inkSoft}
                tick={{ fill: colors.inkSoft, fontSize: 13 }}
              />
              <YAxis
                domain={[40, 'auto']}
                stroke={colors.inkSoft}
                tick={{ fill: colors.inkSoft, fontSize: 13 }}
                width={42}
              />
              <Tooltip content={<ChartTooltip />} />
              <Legend />
              {SLOTS.map((slot) => {
                const color = colors[slot.value];
                const shape = SLOT_SHAPES[slot.value];
                return (
                  <Line
                    key={slot.value}
                    type="monotone"
                    dataKey={slot.value}
                    name={slot.label}
                    stroke={color}
                    strokeWidth={2.5}
                    connectNulls
                    dot={renderMarkerShape(shape, color)}
                    activeDot={{ r: 6 }}
                  />
                );
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="chart-disclaimer">
        General reference range ({RANGE.LOW_BELOW}–{RANGE.HIGH_ABOVE} mg/dl) is a display aid only,
        not medical advice.
      </p>
    </section>
  );
}
