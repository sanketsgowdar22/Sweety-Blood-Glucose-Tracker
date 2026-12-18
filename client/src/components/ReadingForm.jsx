import { Coffee, Minus, Moon, Plus, Sun, Sunrise, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getApiError } from '../api/client.js';
import { MAX_VALUE, MIN_VALUE, SLOTS } from '../constants.js';
import { getTodayDateString } from '../utils/dates.js';
import ErrorMessage from './ErrorMessage.jsx';

const SLOT_ICONS = {
  MORNING_FASTING: Sunrise,
  AFTER_BREAKFAST: Coffee,
  AFTER_LUNCH: Sun,
  AFTER_DINNER: Moon,
};

export default function ReadingForm({
  isOpen = true,
  selectedDate,
  preselectedSlot = '',
  loggedSlots = [],
  editingReading = null,
  onSave,
  onClose,
}) {
  const today = getTodayDateString();
  const initialDate = selectedDate || today;
  const isEditing = Boolean(editingReading);

  const [date, setDate] = useState(initialDate);
  const [slot, setSlot] = useState(preselectedSlot || '');
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const dialogRef = useRef(null);
  const dateInputRef = useRef(null);
  const slotFieldsetRef = useRef(null);
  const valueInputRef = useRef(null);
  const bannerRef = useRef(null);

  const loggedSet = new Set(loggedSlots);

  useEffect(() => {
    if (editingReading) {
      setDate(editingReading.date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
    } else {
      setDate(selectedDate || today);
      setSlot(preselectedSlot || '');
      setValue('');
    }
    setError(null);
  }, [editingReading, isOpen, preselectedSlot, selectedDate, today]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (isOpen) {
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
      valueInputRef.current?.focus();
    } else if (dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    }
  }, [isOpen]);

  const clearFieldError = (fieldName) => {
    setError((prev) => {
      if (!prev) return null;
      if (!prev.field || prev.field === fieldName) return null;
      return prev;
    });
  };

  const focusInvalidControl = (fieldName) => {
    if (fieldName === 'date') {
      dateInputRef.current?.focus();
    } else if (fieldName === 'slot') {
      const targetRadio =
        slotFieldsetRef.current?.querySelector('input[type="radio"]:checked') ||
        slotFieldsetRef.current?.querySelector('input[type="radio"]');
      targetRadio?.focus();
    } else if (fieldName === 'value') {
      valueInputRef.current?.focus();
    } else {
      bannerRef.current?.focus();
    }
  };

  const stepValue = (delta) => {
    clearFieldError('value');
    const trimmed = String(value).trim();
    const parsed = Number(trimmed);
    const next =
      trimmed === '' || !Number.isInteger(parsed)
        ? 100
        : Math.min(MAX_VALUE, Math.max(MIN_VALUE, parsed + delta));
    setValue(String(next));
  };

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
      const nextError = getApiError(err);
      setError(nextError);
      // Wait one microtask so the error element/banner mounts before focusing.
      queueMicrotask(() => focusInvalidControl(nextError.field));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = (e) => {
    e.preventDefault();
    if (!saving) {
      onClose?.();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="reading-dialog"
      aria-labelledby="reading-dialog-title"
      onCancel={handleCancel}
      onClick={(e) => {
        if (e.target === dialogRef.current && !saving) {
          onClose?.();
        }
      }}
    >
      <div className="dialog-surface">
        <div className="dialog-header">
          <h2 id="reading-dialog-title">{isEditing ? 'Edit reading' : 'Add reading'}</h2>
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            aria-label="Close dialog"
            disabled={saving}
            onClick={() => onClose?.()}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {error && !error.field && (
          <ErrorMessage
            ref={bannerRef}
            id="reading-form-error"
            message={error.message}
            variant="banner"
          />
        )}

        {/* Use noValidate so server validation messages always render instead of native tooltips. */}
        <form onSubmit={handleSubmit} className="form" noValidate>
          <div className="form-group">
            <label htmlFor="reading-date">Date</label>
            <input
              ref={dateInputRef}
              id="reading-date"
              type="date"
              max={today}
              value={date}
              aria-invalid={error?.field === 'date' ? 'true' : undefined}
              aria-describedby={error?.field === 'date' ? 'reading-date-error' : undefined}
              onChange={(e) => {
                setDate(e.target.value);
                clearFieldError('date');
              }}
              required
            />
            {error?.field === 'date' && (
              <ErrorMessage id="reading-date-error" message={error.message} />
            )}
          </div>

          <fieldset
            ref={slotFieldsetRef}
            className="slot-fieldset"
            aria-invalid={error?.field === 'slot' ? 'true' : undefined}
            aria-describedby={error?.field === 'slot' ? 'reading-slot-error' : undefined}
          >
            <legend>Time slot</legend>
            <div className="slot-radio-grid">
              {SLOTS.map((item) => {
                const Icon = SLOT_ICONS[item.value] || Sun;
                const isAlreadyLogged =
                  date === selectedDate &&
                  loggedSet.has(item.value) &&
                  editingReading?.slot !== item.value;

                return (
                  <label
                    key={item.value}
                    className={`slot-radio-card ${slot === item.value ? 'is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="slot"
                      value={item.value}
                      checked={slot === item.value}
                      onChange={() => {
                        setSlot(item.value);
                        clearFieldError('slot');
                      }}
                    />
                    <span className="slot-radio-content">
                      <Icon size={18} aria-hidden="true" />
                      <span className="slot-radio-label">{item.label}</span>
                      {isAlreadyLogged && <span className="slot-radio-hint">Already logged</span>}
                    </span>
                  </label>
                );
              })}
            </div>
            {error?.field === 'slot' && (
              <ErrorMessage id="reading-slot-error" message={error.message} />
            )}
          </fieldset>

          <div className="form-group">
            <label htmlFor="reading-value">Glucose value (mg/dl)</label>
            <div className="stepper-row">
              <button
                type="button"
                className="btn btn-secondary stepper-btn"
                aria-label="Decrease by 1"
                onClick={() => stepValue(-1)}
              >
                <Minus size={18} aria-hidden="true" />
              </button>
              <input
                ref={valueInputRef}
                id="reading-value"
                type="number"
                inputMode="numeric"
                min={MIN_VALUE}
                max={MAX_VALUE}
                step={1}
                placeholder="40 – 600"
                className="num stepper-input"
                value={value}
                aria-invalid={error?.field === 'value' ? 'true' : undefined}
                aria-describedby={error?.field === 'value' ? 'reading-value-error' : undefined}
                onChange={(e) => {
                  setValue(e.target.value);
                  clearFieldError('value');
                }}
                required
              />
              <button
                type="button"
                className="btn btn-secondary stepper-btn"
                aria-label="Increase by 1"
                onClick={() => stepValue(1)}
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
            {error?.field === 'value' && (
              <ErrorMessage id="reading-value-error" message={error.message} />
            )}
          </div>

          <div className="dialog-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={() => onClose?.()}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Save reading'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
