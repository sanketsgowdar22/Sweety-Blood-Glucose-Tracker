import { useCallback, useEffect, useState } from 'react';
import apiClient, { getErrorMessage } from '../api/client.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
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
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports(selectedDate);
  }, [fetchReports, selectedDate]);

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

      {error && <ErrorMessage message={error} variant="banner" />}

      {loading ? (
        <p className="loading-text">Loading reports…</p>
      ) : (
        <div className="reports-layout">
          <ReportCard title="Daily" report={reports.daily} variant="main" />
          <div className="reports-range-pair">
            <ReportCard title="Month to date" report={reports.monthToDate} />
            <ReportCard title="Previous month" report={reports.monthly} />
          </div>
        </div>
      )}

      <p className="reference-note">
        Ranges shown are general references. Follow your doctor&apos;s advice.
      </p>
    </div>
  );
}
