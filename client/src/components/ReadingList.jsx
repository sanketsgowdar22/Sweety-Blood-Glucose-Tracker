import { useState } from 'react';
import { formatDisplayDate } from '../utils/dates.js';
import ErrorMessage from './ErrorMessage.jsx';

export default function ReadingList({
  readings,
  selectedDate,
  loading,
  errorMessage,
  onEdit,
  onDelete,
}) {
  const [confirmId, setConfirmId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const handleConfirmDelete = async (id) => {
    setDeletingId(id);
    try {
      await onDelete(id);
      setConfirmId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="card">
      <div className="section-header">
        <h2>Readings for {formatDisplayDate(selectedDate)}</h2>
        <span className="badge">{readings.length} / 4</span>
      </div>

      {errorMessage && <ErrorMessage message={errorMessage} variant="banner" />}

      {loading ? (
        <p className="loading-text">Loading readings...</p>
      ) : readings.length === 0 ? (
        <p className="empty-state">
          No readings logged for {formatDisplayDate(selectedDate)} yet. Use the form above to add one.
        </p>
      ) : (
        <ul className="reading-list">
          {readings.map((reading) => (
            <li key={reading.id} className="reading-row">
              <div className="reading-info">
                <span className="reading-slot">{reading.slotLabel}</span>
                <strong className="reading-value">{reading.value} mg/dl</strong>
              </div>

              <div className="reading-actions">
                {confirmId === reading.id ? (
                  <div className="confirm-inline">
                    <span className="confirm-label">Delete?</span>
                    <button
                      type="button"
                      className="btn btn-danger btn-small"
                      disabled={deletingId === reading.id}
                      onClick={() => handleConfirmDelete(reading.id)}
                    >
                      {deletingId === reading.id ? 'Deleting...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-small"
                      disabled={deletingId === reading.id}
                      onClick={() => setConfirmId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-small"
                      onClick={() => onEdit(reading)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-small btn-danger-outline"
                      onClick={() => setConfirmId(reading.id)}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
