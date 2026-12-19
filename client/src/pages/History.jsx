import { ArrowDown, ArrowUp, Check, ChevronLeft, ChevronRight, Coffee, Moon, Sun, Sunrise } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import apiClient, { getErrorMessage } from '../api/client.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ReadingForm from '../components/ReadingForm.jsx';
import { glucoseStatus } from '../constants.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatRailHeading } from '../utils/dates.js';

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

const LIMIT = 20;

function groupByDate(readings) {
  const groups = [];
  let current = null;
  for (const item of readings) {
    if (!current || current.date !== item.date) {
      current = { date: item.date, items: [] };
      groups.push(current);
    }
    current.items.push(item);
  }
  return groups;
}

export default function History() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const rawPage = searchParams.get('page');
  const page = rawPage === null ? 1 : Number(rawPage);

  const [readings, setReadings] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingReading, setEditingReading] = useState(null);
  const [confirmDeleteReading, setConfirmDeleteReading] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const editOpenerRef = useRef(null);
  const deleteOpenerRef = useRef(null);

  const fetchHistory = useCallback(async (targetPage) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get('/readings', {
        params: { page: rawPage ?? 1, limit: LIMIT },
      });
      setReadings(data.data || []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 0);
    } catch (err) {
      setError(
        !err?.response
          ? "We couldn't reach the server. Check your connection and try again."
          : getErrorMessage(err)
      );
    } finally {
      setLoading(false);
    }
  }, [rawPage]);

  useEffect(() => {
    fetchHistory(page);
  }, [fetchHistory, page]);

  const goToPage = (nextPage) => {
    setSearchParams({ page: String(nextPage) });
  };

  const handleSaveEdit = async (payload) => {
    if (!editingReading) return;
    await apiClient.put(`/readings/${editingReading.id}`, payload);
    setEditingReading(null);
    showToast('Reading updated.');
    queueMicrotask(() => editOpenerRef.current?.focus?.());
    await fetchHistory(page);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteReading) return;
    setDeleting(true);
    setError('');
    try {
      await apiClient.delete(`/readings/${confirmDeleteReading.id}`);
      setConfirmDeleteReading(null);
      showToast('Reading deleted.');
      await fetchHistory(page);
    } catch (err) {
      setConfirmDeleteReading(null);
      queueMicrotask(() => deleteOpenerRef.current?.focus?.());
      setError(
        !err?.response
          ? "We couldn't reach the server. Check your connection and try again."
          : getErrorMessage(err)
      );
    } finally {
      setDeleting(false);
    }
  };

  const groups = groupByDate(readings);

  return (
    <div className="history-page">
      <header className="reports-header">
        <div>
          <h1 tabIndex={-1}>History</h1>
          <p className="muted reports-subtitle">
            {total > 0 ? `${total} readings logged` : 'All your logged readings by date'}
          </p>
        </div>
      </header>

      {error && (
        <div className="error-retry-box">
          <ErrorMessage message={error} variant="banner" />
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={() => fetchHistory(page)}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="history-groups" aria-busy="true" aria-label="Loading reading history">
          <div className="report-panel skeleton-panel" aria-hidden="true">
            <div className="skeleton-block skeleton-heading" />
            <div className="skeleton-block skeleton-bar" />
            <div className="skeleton-block skeleton-bar" />
          </div>
        </div>
      ) : total === 0 && !error ? (
        <section className="report-panel">
          <div className="report-empty">
            <p className="muted">Your readings will appear here once you add them.</p>
            <Link to="/readings" className="btn btn-secondary btn-small">
              Add a reading
            </Link>
          </div>
        </section>
      ) : (
        <>
          <div className="history-groups">
            {groups.map((group) => (
              <section key={group.date} className="report-panel history-group">
                <h2 className="history-date-heading">{formatRailHeading(group.date)}</h2>
                <ol className="report-readings">
                  {group.items.map((reading) => {
                    const SlotIcon = SLOT_ICONS[reading.slot] || Sun;
                    const status = glucoseStatus(reading.value);
                    const StatusIcon = STATUS_ICONS[status.key];
                    return (
                      <li key={reading.id} className="report-reading-row">
                        <span className="slot-identity">
                          <SlotIcon size={18} className="slot-icon" aria-hidden="true" />
                          <span className="slot-label">{reading.slotLabel}</span>
                        </span>
                        <div className="history-row-right">
                          <span className="slot-metrics">
                            <span className="report-reading-value num">
                              {reading.value}
                              <small> mg/dl</small>
                            </span>
                            <span className={`chip chip-${status.key}`}>
                              <StatusIcon size={14} aria-hidden="true" />
                              <span>{status.label}</span>
                            </span>
                          </span>
                          <div className="slot-actions">
                            <button
                              type="button"
                              className="btn-text"
                              aria-label={`Edit ${reading.slotLabel} reading on ${group.date}`}
                              onClick={() => {
                                editOpenerRef.current = document.activeElement;
                                setEditingReading(reading);
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn-text btn-text-danger"
                              aria-label={`Delete ${reading.slotLabel} reading on ${group.date}`}
                              onClick={() => {
                                deleteOpenerRef.current = document.activeElement;
                                setConfirmDeleteReading(reading);
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>

          {totalPages > 0 && (
            <nav className="pagination-bar" aria-label="History pages">
              <button
                type="button"
                className="btn btn-secondary btn-small"
                disabled={!Number.isInteger(page) || page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                <ChevronLeft size={16} aria-hidden="true" />
                <span>Previous</span>
              </button>

              <span className="pagination-status num">
                Page {Number.isInteger(page) && page >= 1 ? page : 1} of {totalPages}
              </span>

              <button
                type="button"
                className="btn btn-secondary btn-small"
                disabled={!Number.isInteger(page) || page >= totalPages}
                onClick={() => goToPage(page + 1)}
              >
                <span>Next</span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}

      <ReadingForm
        isOpen={Boolean(editingReading)}
        selectedDate={editingReading?.date}
        editingReading={editingReading}
        onSave={handleSaveEdit}
        onClose={() => {
          setEditingReading(null);
          queueMicrotask(() => editOpenerRef.current?.focus?.());
        }}
      />

      <ConfirmDialog
        reading={confirmDeleteReading}
        deleting={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setConfirmDeleteReading(null);
          queueMicrotask(() => deleteOpenerRef.current?.focus?.());
        }}
      />
    </div>
  );
}
