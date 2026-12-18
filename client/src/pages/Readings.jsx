import { useCallback, useEffect, useState } from 'react';
import apiClient, { getErrorMessage } from '../api/client.js';
import ReadingForm from '../components/ReadingForm.jsx';
import ReadingList from '../components/ReadingList.jsx';
import { formatDisplayDate, getTodayDateString } from '../utils/dates.js';

export default function Readings() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [editingReading, setEditingReading] = useState(null);

  const fetchReadings = useCallback(async (date) => {
    setLoading(true);
    setListError('');
    try {
      const { data } = await apiClient.get('/readings', { params: { date } });
      setReadings(data);
    } catch (err) {
      setListError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReadings(selectedDate);
  }, [fetchReadings, selectedDate]);

  const handleSave = async (payload) => {
    if (editingReading) {
      const { data } = await apiClient.put(`/readings/${editingReading.id}`, payload);
      setEditingReading(null);
      if (data.date !== selectedDate) {
        setSelectedDate(data.date);
      } else {
        await fetchReadings(selectedDate);
      }
      return;
    }

    const { data } = await apiClient.post('/readings', payload);
    if (data.date !== selectedDate) {
      setSelectedDate(data.date);
    } else {
      await fetchReadings(selectedDate);
    }
  };

  const handleDelete = async (id) => {
    setListError('');
    try {
      await apiClient.delete(`/readings/${id}`);
      if (editingReading?.id === id) {
        setEditingReading(null);
      }
      await fetchReadings(selectedDate);
    } catch (err) {
      setListError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <section className="card date-bar">
        <div>
          <h1 tabIndex={-1}>Daily Readings</h1>
          <p className="muted">Viewing {formatDisplayDate(selectedDate)}</p>
        </div>

        <div className="form-group">
          <label htmlFor="filter-date">Select date</label>
          <input
            id="filter-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => {
              const nextDate = e.target.value || today;
              setSelectedDate(nextDate);
              setEditingReading(null);
            }}
          />
        </div>
      </section>

      <ReadingForm
        selectedDate={selectedDate}
        editingReading={editingReading}
        onSave={handleSave}
        onCancelEdit={() => setEditingReading(null)}
      />

      <ReadingList
        readings={readings}
        selectedDate={selectedDate}
        loading={loading}
        errorMessage={listError}
        onEdit={(reading) => setEditingReading(reading)}
        onDelete={handleDelete}
      />
    </div>
  );
}
