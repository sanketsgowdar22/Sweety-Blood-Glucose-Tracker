import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import ReportCard from '../components/ReportCard.jsx';

describe('ReportCard', () => {
  test('shows friendly empty state and Add a reading link when count is 0', () => {
    render(
      <MemoryRouter>
        <ReportCard
          title="Previous month"
          report={{
            type: 'monthly',
            from: '2026-09-01',
            to: '2026-09-30',
            count: 0,
            highest: null,
            lowest: null,
            average: null,
          }}
        />
      </MemoryRouter>
    );

    expect(
      screen.getByText('No readings for this period yet. Add a reading to see your report.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /add a reading/i })).toHaveAttribute('href', '/readings');
    expect(screen.queryByText(/nan/i)).not.toBeInTheDocument();
  });

  test('renders stats, RangeBar, and daily readings when count > 0 (including equal min/max)', () => {
    render(
      <MemoryRouter>
        <ReportCard
          title="Daily"
          variant="main"
          report={{
            type: 'daily',
            from: '2026-10-15',
            to: '2026-10-15',
            count: 1,
            highest: 110,
            lowest: 110,
            average: 110,
            readings: [
              { id: 1, slot: 'MORNING_FASTING', slotLabel: 'Morning (fasting)', value: 110 },
            ],
          }}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Daily' })).toBeInTheDocument();
    expect(screen.getByText('1 reading')).toBeInTheDocument();
    expect(screen.getByLabelText('Lowest 110, average 110.0, highest 110 mg/dl')).toBeInTheDocument();
    expect(screen.getByText('Morning (fasting)')).toBeInTheDocument();
    expect(screen.getByText('In range')).toBeInTheDocument();
  });
});
