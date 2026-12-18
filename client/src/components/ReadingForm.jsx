import { useEffect, useState } from 'react';
import { getApiError } from '../api/client.js';
import { MAX_VALUE, MIN_VALUE, SLOTS } from '../constants.js';
import { getTodayDateString } from '../utils/dates.js';
import ErrorMessage from './ErrorMessage.jsx';

export default function ReadingForm({
  selectedDate,
  preselectedSlot = '',
  editingReading,
  onSave,
  onCancelEdit,
}) {
  const today = getTodayDateString();
  const isEditing = Boolean(editingReading);

  const [date, setDate] = useState(selectedDate);
  const [slot, setSlot] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingReading) {
      setDate(editingReading.date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
      setError(null);
    } else {
      setDate(selectedDate);
      setSlot(preselectedSlot || '');
      setValue('');
      setError(null);
    }
  }, [editingReading, preselectedSlot, selectedDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      await onSave({ date, slot, value });
      if (!isEditing) {
        setSlot('');
        setValue('');
      }
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card">
      <div className="section-header">
        <h2>{isEditing ? 'Edit reading' : 'Add reading'}</h2>
        {isEditing && (
          <button type="button" className="btn btn-secondary btn-small" onClick={onCancelEdit}>
            Cancel
          </button>
        )}
      </div>

      {error && !error.field && <ErrorMessage message={error.message} variant="banner" />}

      {/* Use noValidate so all server-side validation messages render consistently in the UI. */}
      <form onSubmit={handleSubmit} className="form" noValidate>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="reading-date">Date</label>
            <input
              id="reading-date"
              type="date"
              max={today}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setError(null);
              }}
              required
            />
            {error?.field === 'date' && <ErrorMessage message={error.message} />}
          </div>

          <div className="form-group">
            <label htmlFor="reading-slot">Time slot</label>
            <select
              id="reading-slot"
              value={slot}
              onChange={(e) => {
                setSlot(e.target.value);
                setError(null);
              }}
              required
            >
              <option value="">Select a time slot</option>
              {SLOTS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            {error?.field === 'slot' && <ErrorMessage message={error.message} />}
          </div>

          <div className="form-group">
            <label htmlFor="reading-value">Glucose value (mg/dl)</label>
            <input
              id="reading-value"
              type="number"
              min={MIN_VALUE}
              max={MAX_VALUE}
              step={1}
              placeholder="40 – 600"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setError(null);
              }}
              required
            />
            {error?.field === 'value' && <ErrorMessage message={error.message} />}
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEditing ? 'Update reading' : 'Save reading'}
          </button>
        </div>
      </form>
    </section>
  );
}
