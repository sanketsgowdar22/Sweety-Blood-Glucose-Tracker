import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import ReadingForm from '../components/ReadingForm.jsx';

describe('ReadingForm', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('renders labelled controls for Date, Time slot, and Glucose value', () => {
    render(<ReadingForm isOpen selectedDate="2026-10-15" onSave={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByLabelText('Date')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /time slot/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /morning \(fasting\)/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /after breakfast/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /after lunch/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /after dinner/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/glucose value \(mg\/dl\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Decrease by 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Increase by 1' })).toBeInTheDocument();
  });

  test('sets the date input max attribute to today', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-15T10:00:00Z'));

    render(<ReadingForm isOpen selectedDate="2026-10-15" onSave={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByLabelText('Date')).toHaveAttribute('max', '2026-10-15');
  });

  test('shows server slot error message and marks the slot fieldset invalid', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValueOnce({
      response: {
        data: {
          error: {
            code: 'DUPLICATE_SLOT',
            field: 'slot',
            message: 'You already have an After lunch reading for this date.',
          },
        },
      },
    });

    render(<ReadingForm isOpen selectedDate="2026-10-15" onSave={onSave} onClose={vi.fn()} />);

    await user.click(screen.getByRole('radio', { name: /after lunch/i }));
    await user.type(screen.getByLabelText(/glucose value \(mg\/dl\)/i), '145');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('You already have an After lunch reading for this date.')
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /time slot/i })).toHaveAttribute(
      'aria-invalid',
      'true'
    );
  });

  test('shows server empty-value message when submitted with blank glucose value', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValueOnce({
      response: {
        data: {
          error: {
            code: 'VALIDATION_ERROR',
            field: 'value',
            message: 'Please enter a glucose value.',
          },
        },
      },
    });

    render(<ReadingForm isOpen selectedDate="2026-10-15" onSave={onSave} onClose={vi.fn()} />);

    await user.click(screen.getByRole('radio', { name: /morning \(fasting\)/i }));
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(screen.getByLabelText(/glucose value \(mg\/dl\)/i)).toHaveAttribute(
      'aria-invalid',
      'true'
    );
  });

  test('submits valid reading payload once and disables Save button while saving', async () => {
    const user = userEvent.setup();
    let resolveSave;
    const onSave = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        })
    );

    render(<ReadingForm isOpen selectedDate="2026-10-15" onSave={onSave} onClose={vi.fn()} />);

    await user.click(screen.getByRole('radio', { name: /after breakfast/i }));
    await user.type(screen.getByLabelText(/glucose value \(mg\/dl\)/i), '132');

    const saveBtn = screen.getByRole('button', { name: /save reading/i });
    await user.click(saveBtn);

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({
      date: '2026-10-15',
      slot: 'AFTER_BREAKFAST',
      value: '132',
    });
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();

    resolveSave();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /save reading/i })).toBeEnabled();
    });
  });

  test('pre-fills fields in edit mode and submits updated payload', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValueOnce();
    const editingReading = {
      id: 7,
      date: '2026-10-14',
      slot: 'AFTER_DINNER',
      slotLabel: 'After dinner',
      value: 165,
    };

    render(
      <ReadingForm
        isOpen
        selectedDate="2026-10-15"
        editingReading={editingReading}
        onSave={onSave}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Date')).toHaveValue('2026-10-14');
    expect(screen.getByRole('radio', { name: /after dinner/i })).toBeChecked();
    const valueInput = screen.getByLabelText(/glucose value \(mg\/dl\)/i);
    expect(valueInput).toHaveValue(165);

    await user.clear(valueInput);
    await user.type(valueInput, '150');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(onSave).toHaveBeenCalledWith({
      date: '2026-10-14',
      slot: 'AFTER_DINNER',
      value: '150',
    });
  });
});
