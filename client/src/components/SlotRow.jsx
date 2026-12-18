import { ArrowDown, ArrowUp, Check, Coffee, Moon, Plus, Sun, Sunrise } from 'lucide-react';
import { glucoseStatus } from '../constants.js';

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
  onAdd,
  onEdit,
  onDelete,
  highlight = false,
}) {
  const SlotIcon = SLOT_ICONS[slot] || Sun;
  const status = reading ? glucoseStatus(reading.value) : null;
  const StatusIcon = status ? STATUS_ICONS[status.key] : null;

  return (
    <li className={`slot-row ${reading ? 'is-logged' : 'is-open'} ${highlight ? 'just-saved' : ''}`}>
      <span className="slot-node" aria-hidden="true" />

      <div className="slot-identity">
        <SlotIcon size={20} className="slot-icon" aria-hidden="true" />
        <span className="slot-label">{label}</span>
      </div>

      {reading ? (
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
              onClick={() => onEdit(reading)}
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
          <button type="button" className="btn-ghost" onClick={() => onAdd(slot)}>
            <Plus size={16} aria-hidden="true" />
            <span>Add reading</span>
          </button>
        </div>
      )}
    </li>
  );
}
