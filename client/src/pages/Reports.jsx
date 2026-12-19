import { useCallback, useEffect, useState } from 'react';
import apiClient, { getErrorMessage } from '../api/client.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ReadingsChart from '../components/ReadingsChart.jsx';
import ReportCard from '../components/ReportCard.jsx';
import { formatDisplayDate, getTodayDateString } from '../utils/dates.js';

export default function Reports() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [reports, setReports] = useState({
    daily: null,
    monthToDate: null,
    monthly: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [chartRange, setChartRange] = useState('month-to-date');
  const [chartReport, setChartReport] = useState(null);
  const [chartLoading, setChartLoading] = useState(true);
  const [chartError, setChartError] = useState('');

  const fetchReports = useCallback(async (date) => {
    setLoading(true);
    setError('');
    try {
      const [dailyRes, mtdRes, monthlyRes] = await Promise.all([
        apiClient.get('/reports/daily', { params: { date } }),
        apiClient.get('/reports/month-to-date', { params: { date } }),
        apiClient.get('/reports/monthly', { params: { date } }),
      ]);

      setReports({
        daily: dailyRes.data,
        monthToDate: mtdRes.data,
        monthly: monthlyRes.data,
      });
    } catch (err) {
      if (!err?.response) {
        setError("We couldn't reach the server. Check your connection and try again.");
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchChart = useCallback(async (range, date) => {
    setChartLoading(true);
    setChartError('');
    try {
      const { data } = await apiClient.get('/reports/chart', {
        params: { range, date },
      });
      setChartReport(data);
    } catch (err) {
      if (!err?.response) {
        setChartError("We couldn't reach the server. Check your connection and try again.");
      } else {
        setChartError(getErrorMessage(err));
      }
    } finally {
      setChartLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports(selectedDate);
  }, [fetchReports, selectedDate]);

  useEffect(() => {
    fetchChart(chartRange, selectedDate);
  }, [chartRange, fetchChart, selectedDate]);

  return (
    <div className="reports-page">
      <header className="reports-header">
        <div>
          <h1 tabIndex={-1}>Glucose Reports</h1>
          <p className="muted reports-subtitle">Summary relative to {formatDisplayDate(selectedDate)}</p>
        </div>

        <div className="form-group reports-date-field">
          <label htmlFor="report-date">Select date</label>
          <input
            id="report-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value || today)}
          />
        </div>
      </header>

      {error && (
        <div className="error-retry-box">
          <ErrorMessage message={error} variant="banner" />
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={() => fetchReports(selectedDate)}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="reports-layout" aria-busy="true" aria-label="Loading reports">
          <div className="report-panel skeleton-panel" aria-hidden="true">
            <div className="skeleton-block skeleton-heading" />
            <div className="skeleton-block skeleton-bar" />
          </div>
          <div className="reports-range-pair" aria-hidden="true">
            <div className="report-panel skeleton-panel">
              <div className="skeleton-block skeleton-heading" />
              <div className="skeleton-block skeleton-bar" />
            </div>
            <div className="report-panel skeleton-panel">
              <div className="skeleton-block skeleton-heading" />
              <div className="skeleton-block skeleton-bar" />
            </div>
          </div>
        </div>
      ) : (
        <div className="reports-layout">
          <ReportCard title="Daily" report={reports.daily} variant="main" />
          <div className="reports-range-pair">
            <ReportCard title="Month to date" report={reports.monthToDate} />
            <ReportCard title="Previous month" report={reports.monthly} />
          </div>
        </div>
      )}

      <ReadingsChart
        chartReport={chartReport}
        range={chartRange}
        onRangeChange={setChartRange}
        loading={chartLoading}
        error={chartError}
        onRetry={() => fetchChart(chartRange, selectedDate)}
      />

      <p className="reference-note">
        Ranges shown are general references. Follow your doctor&apos;s advice.
      </p>
    </div>
  );
}
