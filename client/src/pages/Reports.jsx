import { useEffect, useState } from 'react';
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

  useEffect(() => {
    let active = true;

    async function fetchReports() {
      setLoading(true);
      setError('');
      try {
        const [dailyRes, mtdRes, monthlyRes] = await Promise.all([
          apiClient.get('/reports/daily', { params: { date: selectedDate } }),
          apiClient.get('/reports/month-to-date', { params: { date: selectedDate } }),
          apiClient.get('/reports/monthly', { params: { date: selectedDate } }),
        ]);

        if (active) {
          setReports({
            daily: dailyRes.data,
            monthToDate: mtdRes.data,
            monthly: monthlyRes.data,
          });
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchReports();
    return () => {
      active = false;
    };
  }, [selectedDate]);

  return (
    <div>
      <section className="card date-bar">
        <div>
          <h1 tabIndex={-1}>Glucose Reports</h1>
          <p className="muted">Summary relative to {formatDisplayDate(selectedDate)}</p>
        </div>

        <div className="form-group">
          <label htmlFor="report-date">Select date</label>
          <input
            id="report-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value || today)}
          />
        </div>
      </section>

      {error && <ErrorMessage message={error} variant="banner" />}

      {loading ? (
        <section className="card">
          <p className="loading-text">Loading reports...</p>
        </section>
      ) : (
        <div className="reports-grid">
          <ReportCard title="Daily" report={reports.daily} />
          <ReportCard title="Month-to-date" report={reports.monthToDate} />
          <ReportCard title="Previous month" report={reports.monthly} />
        </div>
      )}
    </div>
  );
}
