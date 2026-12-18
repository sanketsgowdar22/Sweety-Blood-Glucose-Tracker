import { useEffect, useRef } from 'react';
import { formatDisplayDate } from '../utils/dates.js';

export default function ConfirmDialog({
  reading,
  deleting = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const cancelBtnRef = useRef(null);
  const isOpen = Boolean(reading);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
      cancelBtnRef.current?.focus();
    } else if (dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-body"
      onCancel={(e) => {
        e.preventDefault();
        if (!deleting) onCancel?.();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !deleting) {
          onCancel?.();
        }
      }}
    >
      <div className="dialog-surface">
        <h2 id="confirm-dialog-title">Delete this reading?</h2>
        <p id="confirm-dialog-body" className="confirm-body">
          {reading
            ? `${reading.slotLabel}, ${reading.value} mg/dl on ${formatDisplayDate(reading.date)}. This cannot be undone.`
            : ''}
        </p>

        <div className="dialog-actions">
          <button
            ref={cancelBtnRef}
            type="button"
            className="btn btn-secondary"
            disabled={deleting}
            onClick={() => onCancel?.()}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={deleting}
            onClick={() => onConfirm?.()}
          >
            {deleting ? 'Deleting…' : 'Delete reading'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
