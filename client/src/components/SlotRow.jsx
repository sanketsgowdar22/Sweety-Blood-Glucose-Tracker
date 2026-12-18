import { ArrowDown, ArrowUp, Check, Coffee, Minus, Moon, Plus, Sun, Sunrise } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getApiError } from '../api/client.js';
import { glucoseStatus, MAX_VALUE, MIN_VALUE } from '../constants.js';
import ErrorMessage from './ErrorMessage.jsx';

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

export default function SlotRow({
  slot,
  label,
  reading,
  inlineMode = null,
  onStartAdd,
  onStartEdit,
  onOpenFullEdit,
  onCancelInline,
  onSaveInline,
  onDelete,
  highlight = false,
}) {
  const SlotIcon = SLOT_ICONS[slot] || Sun;
  const status = reading ? glucoseStatus(reading.value) : null;
  const StatusIcon = status ? STATUS_ICONS[status.key] : null;

  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (inlineMode === 'edit' && reading) {
      setValue(String(reading.value));
      setError(null);
      queueMicrotask(() => inputRef.current?.focus());
    } else if (inlineMode === 'add') {
      setValue('');
      setError(null);
      queueMicrotask(() => inputRef.current?.focus());
    }
  }, [inlineMode, reading]);

  const stepValue = (delta) => {
    setError(null);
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
      await onSaveInline(value);
    } catch (err) {
      setError(getApiError(err));
      queueMicrotask(() => inputRef.current?.focus());
    } finally {
      setSaving(false);
    }
  };

  const isInlineActive = inlineMode === 'add' || inlineMode === 'edit';

  return (
    <li
      className={`slot-row ${reading ? 'is-logged' : 'is-open'} ${isInlineActive ? 'is-editing-inline' : ''} ${highlight ? 'just-saved' : ''}`}
    >
      <span className="slot-node" aria-hidden="true" />

      <div className="slot-identity">
        <SlotIcon size={20} className="slot-icon" aria-hidden="true" />
        <span className="slot-label">{label}</span>
      </div>

      {isInlineActive ? (
        <form className="slot-inline-form" onSubmit={handleSubmit} noValidate>
          <div className="slot-inline-controls">
            <label htmlFor={`inline-value-${slot}`} className="visually-hidden">
              Glucose value (mg/dl) for {label}
            </label>
            <div className="slot-inline-stepper">
              <button
                type="button"
                className="btn btn-secondary stepper-btn"
                aria-label="Decrease by 1"
                disabled={saving}
                onClick={() => stepValue(-1)}
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <input
                ref={inputRef}
                id={`inline-value-${slot}`}
                type="number"
                inputMode="numeric"
                min={MIN_VALUE}
                max={MAX_VALUE}
                step={1}
                placeholder="40–600"
                className="num slot-inline-input"
                value={value}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? `inline-error-${slot}` : undefined}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError(null);
                }}
              />
              <button
                type="button"
                className="btn btn-secondary stepper-btn"
                aria-label="Increase by 1"
                disabled={saving}
                onClick={() => stepValue(1)}
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="slot-inline-actions">
              <button type="submit" className="btn btn-primary btn-small" disabled={saving}>
                {saving ? 'Saving…' : inlineMode === 'edit' ? 'Save changes' : 'Save reading'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                disabled={saving}
                onClick={onCancelInline}
              >
                Cancel
              </button>
              {inlineMode === 'edit' && reading && (
                <button
                  type="button"
                  className="btn-text"
                  disabled={saving}
                  onClick={() => onOpenFullEdit(reading)}
                >
                  Change date/slot
                </button>
              )}
            </div>
          </div>

          {error && <ErrorMessage id={`inline-error-${slot}`} message={error.message} />}
        </form>
      ) : reading ? (
        <div className="slot-reading">
          <div className="slot-metrics">
            <span className="slot-value num">
              {reading.value}
              <small> mg/dl</small>
            </span>
            <span className={`chip chip-${status.key}`}>
              <StatusIcon size={14} aria-hidden="true" />
              <span>{status.label}</span>
            </span>
          </div>

          <div className="slot-actions">
            <button
              type="button"
              className="btn-text"
              onClick={() => onStartEdit(reading)}
              aria-label={`Edit ${label} reading`}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn-text btn-text-danger"
              onClick={() => onDelete(reading)}
              aria-label={`Delete ${label} reading`}
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div className="slot-open-action">
          <button type="button" className="btn-ghost" onClick={() => onStartAdd(slot)}>
            <Plus size={16} aria-hidden="true" />
            <span>Add reading</span>
          </button>
        </div>
      )}
    </li>
  );
}
