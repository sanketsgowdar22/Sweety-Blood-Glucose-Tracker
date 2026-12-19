import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import apiClient, { getErrorMessage } from '../api/client.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ReadingForm from '../components/ReadingForm.jsx';
import SlotRow from '../components/SlotRow.jsx';
import { SLOTS } from '../constants.js';
import { useToast } from '../context/ToastContext.jsx';
import {
  formatRailHeading,
  formatShortDay,
  getTodayDateString,
  shiftDateString,
} from '../utils/dates.js';

export default function Readings() {
  const today = getTodayDateString();
  const { showToast } = useToast();

  const [selectedDate, setSelectedDate] = useState(today);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [preselectedSlot, setPreselectedSlot] = useState('');
  const [inlineAddSlot, setInlineAddSlot] = useState('');
  const [inlineEditId, setInlineEditId] = useState(null);
  const [confirmDeleteReading, setConfirmDeleteReading] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [lastSavedId, setLastSavedId] = useState(null);

  const openerRef = useRef(null);
  const deleteOpenerRef = useRef(null);

  const fetchReadings = useCallback(async (date) => {
    setLoading(true);
    setListError('');
    try {
      const { data } = await apiClient.get('/readings', { params: { date } });
      setReadings(data.data || []);
    } catch (err) {
      if (!err?.response) {
        setListError("We couldn't reach the server. Check your connection and try again.");
      } else {
        setListError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReadings(selectedDate);
  }, [fetchReadings, selectedDate]);

  useEffect(() => {
    if (!lastSavedId) return;
    const timer = setTimeout(() => setLastSavedId(null), 2000);
    return () => clearTimeout(timer);
  }, [lastSavedId]);

  const readingsBySlot = new Map(readings.map((item) => [item.slot, item]));
  const nextOpenSlot = SLOTS.find((item) => !readingsBySlot.has(item.value))?.value || SLOTS[0].value;
  const loggedSlots = readings.map((item) => item.slot);

  const openAddDialog = (slotValue) => {
    openerRef.current = document.activeElement;
    setInlineAddSlot('');
    setInlineEditId(null);
    setEditingReading(null);
    setPreselectedSlot(slotValue);
    setDialogOpen(true);
  };

  const openEditDialog = (reading) => {
    openerRef.current = document.activeElement;
    setInlineAddSlot('');
    setInlineEditId(null);
    setEditingReading(reading);
    setPreselectedSlot('');
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingReading(null);
    setPreselectedSlot('');
    queueMicrotask(() => openerRef.current?.focus?.());
  };

  const openDeleteDialog = (reading) => {
    deleteOpenerRef.current = document.activeElement;
    setConfirmDeleteReading(reading);
  };

  const closeDeleteDialog = (restoreFocus = true) => {
    setConfirmDeleteReading(null);
    if (restoreFocus) {
      queueMicrotask(() => deleteOpenerRef.current?.focus?.());
    }
  };

  const handleSave = async (payload) => {
    if (editingReading) {
      const { data } = await apiClient.put(`/readings/${editingReading.id}`, payload);
      closeDialog();
      setLastSavedId(data.id);
      showToast('Reading updated.');
      if (data.date !== selectedDate) {
        setSelectedDate(data.date);
      } else {
        await fetchReadings(selectedDate);
      }
      return;
    }

    const { data } = await apiClient.post('/readings', payload);
    closeDialog();
    setLastSavedId(data.id);
    showToast('Reading saved.');
    if (data.date !== selectedDate) {
      setSelectedDate(data.date);
    } else {
      await fetchReadings(selectedDate);
    }
  };

  const handleInlineAddSave = async (slot, value) => {
    const { data } = await apiClient.post('/readings', { date: selectedDate, slot, value });
    setInlineAddSlot('');
    setLastSavedId(data.id);
    showToast('Reading saved.');
    await fetchReadings(selectedDate);
  };

  const handleInlineEditSave = async (reading, value) => {
    const { data } = await apiClient.put(`/readings/${reading.id}`, {
      date: reading.date,
      slot: reading.slot,
      value,
    });
    setInlineEditId(null);
    setLastSavedId(data.id);
    showToast('Reading updated.');
    await fetchReadings(selectedDate);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteReading) return;
    setDeleting(true);
    setListError('');
    try {
      await apiClient.delete(`/readings/${confirmDeleteReading.id}`);
      closeDeleteDialog(false);
      showToast('Reading deleted.');
      await fetchReadings(selectedDate);
    } catch (err) {
      closeDeleteDialog(true);
      setListError(
        !err?.response
          ? "We couldn't reach the server. Check your connection and try again."
          : getErrorMessage(err)
      );
    } finally {
      setDeleting(false);
    }
  };

  const changeDay = (nextDate) => {
    if (nextDate > today) return;
    setSelectedDate(nextDate);
    setEditingReading(null);
    setPreselectedSlot('');
    setInlineAddSlot('');
    setInlineEditId(null);
    setDialogOpen(false);
    setConfirmDeleteReading(null);
  };

  const summaryText =
    readings.length === 0
      ? `No readings for ${formatShortDay(selectedDate)} yet.`
      : selectedDate === today
        ? `${readings.length} of 4 readings logged today`
        : `${readings.length} of 4 readings logged on ${formatShortDay(selectedDate)}`;

  return (
    <div className="readings-page">
      <header className="rail-header">
        <div className="rail-title-block">
          <h1 tabIndex={-1}>{formatRailHeading(selectedDate)}</h1>
        </div>

        <div className="day-controls">
          <div className="day-nav" role="group" aria-label="Change day">
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              aria-label="Previous day"
              onClick={() => changeDay(shiftDateString(selectedDate, -1))}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-small"
              disabled={selectedDate === today}
              onClick={() => changeDay(today)}
            >
              Today
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-icon"
              aria-label="Next day"
              disabled={selectedDate >= today}
              onClick={() => changeDay(shiftDateString(selectedDate, 1))}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="go-to-day">
            <label htmlFor="go-to-day" className="visually-hidden">
              Go to day
            </label>
            <input
              id="go-to-day"
              type="date"
              max={today}
              value={selectedDate}
              onChange={(e) => changeDay(e.target.value || today)}
            />
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openAddDialog(nextOpenSlot)}
          >
            <Plus size={18} aria-hidden="true" />
            <span>Add reading</span>
          </button>
        </div>
      </header>

      {listError && (
        <div className="error-retry-box">
          <ErrorMessage message={listError} variant="banner" />
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={() => fetchReadings(selectedDate)}
          >
            Retry
          </button>
        </div>
      )}

      <section className="rail-section" aria-busy={loading}>
        {loading ? (
          <ol className="day-rail" aria-label="Loading readings">
            {SLOTS.map((item) => (
              <li key={item.value} className="slot-row skeleton-row" aria-hidden="true">
                <span className="slot-node" />
                <span className="skeleton-block skeleton-label" />
                <span className="skeleton-block skeleton-value" />
              </li>
            ))}
          </ol>
        ) : (
          <ol className="day-rail">
            {SLOTS.map((item) => {
              const reading = readingsBySlot.get(item.value) || null;
              const inlineMode =
                reading && inlineEditId === reading.id
                  ? 'edit'
                  : !reading && inlineAddSlot === item.value
                    ? 'add'
                    : null;

              return (
                <SlotRow
                  key={item.value}
                  slot={item.value}
                  label={item.label}
                  reading={reading}
                  inlineMode={inlineMode}
                  highlight={Boolean(reading && reading.id === lastSavedId)}
                  onStartAdd={(slotValue) => {
                    setInlineEditId(null);
                    setInlineAddSlot(slotValue);
                  }}
                  onStartEdit={(targetReading) => {
                    setInlineAddSlot('');
                    setInlineEditId(targetReading.id);
                  }}
                  onOpenFullEdit={openEditDialog}
                  onCancelInline={() => {
                    setInlineAddSlot('');
                    setInlineEditId(null);
                  }}
                  onSaveInline={(val) =>
                    inlineMode === 'edit' && reading
                      ? handleInlineEditSave(reading, val)
                      : handleInlineAddSave(item.value, val)
                  }
                  onDelete={openDeleteDialog}
                />
              );
            })}
          </ol>
        )}

        {!loading && <p className="rail-summary">{summaryText}</p>}
      </section>

      <ReadingForm
        isOpen={dialogOpen}
        selectedDate={selectedDate}
        preselectedSlot={preselectedSlot}
        loggedSlots={loggedSlots}
        editingReading={editingReading}
        onSave={handleSave}
        onClose={closeDialog}
      />

      <ConfirmDialog
        reading={confirmDeleteReading}
        deleting={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => closeDeleteDialog(true)}
      />
    </div>
  );
}
