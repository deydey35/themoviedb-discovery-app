// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import AverageDurationWidget from './AverageDurationWidget';

afterEach(() => {
  cleanup();
});

describe('AverageDurationWidget', () => {
  // The successful state shows the supplied average and its unit.
  it('renders the average duration in minutes', () => {
    // Arrange: provide the average calculated from valid runtimes.
    const props = {
      status: 'success',
      averageDurationMinutes: 107,
    } as const;

    // Act: render the widget.
    render(<AverageDurationWidget {...props} />);

    // Assert: the accessible widget displays the expected value and unit.
    expect(
      screen.getByRole('heading', { name: 'Durée moyenne', level: 2 }),
    ).toBeTruthy();
    expect(screen.getByText('107')).toBeTruthy();
    expect(screen.getByText('min')).toBeTruthy();
  });

  // Fractional values use French decimal punctuation on the dashboard.
  it('formats a fractional average using French number conventions', () => {
    // Arrange: provide an average containing a fractional minute.
    const props = {
      status: 'success',
      averageDurationMinutes: 98.5,
    } as const;

    // Act: render the widget.
    render(<AverageDurationWidget {...props} />);

    // Assert: the fraction is localized without changing the displayed unit.
    expect(screen.getByText('98,5')).toBeTruthy();
    expect(screen.getByText('min')).toBeTruthy();
  });

  // Loading announces progress and marks the widget as busy.
  it('renders the loading state', () => {
    // Arrange: prepare the loading widget.
    const props = { status: 'loading' } as const;

    // Act: render the widget.
    render(<AverageDurationWidget {...props} />);

    // Assert: the status message is visible and the widget is busy.
    expect(screen.getByRole('status').textContent).toBe(
      'Calcul de la durée moyenne...',
    );
    expect(
      screen
        .getByRole('article', { name: 'Durée moyenne' })
        .getAttribute('aria-busy'),
    ).toBe('true');
  });

  // Missing runtime data stays empty instead of displaying an invented zero.
  it('renders the empty state without a zero value', () => {
    // Arrange: prepare a catalogue without valid runtimes.
    const props = { status: 'empty' } as const;

    // Act: render the widget.
    render(<AverageDurationWidget {...props} />);

    // Assert: the empty state is announced and no numeric fallback appears.
    expect(screen.getByRole('status').textContent).toBe(
      'Aucune durée de film disponible.',
    );
    expect(screen.queryByText('0')).toBeNull();
    expect(screen.queryByText('min')).toBeNull();
  });

  // A failed load is exposed as an accessible alert.
  it('renders the default error message', () => {
    // Arrange: prepare an error without a custom message.
    const props = { status: 'error' } as const;

    // Act: render the widget.
    render(<AverageDurationWidget {...props} />);

    // Assert: the error is announced to assistive technology.
    expect(screen.getByRole('alert').textContent).toBe(
      'Impossible de charger la durée moyenne.',
    );
  });

  // A caller can replace the default error with a useful explanation.
  it('renders a custom error message', () => {
    // Arrange: provide the error returned by the caller.
    const props = {
      status: 'error',
      message: 'Le catalogue est indisponible.',
    } as const;

    // Act: render the widget.
    render(<AverageDurationWidget {...props} />);

    // Assert: the caller's explanation is announced.
    expect(screen.getByRole('alert').textContent).toBe(
      'Le catalogue est indisponible.',
    );
  });
});
