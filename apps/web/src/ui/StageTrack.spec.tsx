import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StageTrack } from './StageTrack';

describe('StageTrack', () => {
  afterEach(() => vi.useRealTimers());

  it('marks the current stage and names it for assistive technology', () => {
    const { container } = render(<StageTrack stage="submitted" updatedLabel="2h ago" />);
    expect(container.querySelector('[aria-current="step"]')).toHaveTextContent('Submitted');
    expect(container.querySelector('.stage-track')).toHaveAttribute(
      'aria-label',
      'Current stage: Submitted to customs',
    );
    const caption = container.querySelector('.stage-track__caption');
    expect(caption).toHaveTextContent('Updated 2h ago');
    expect(caption).not.toHaveTextContent('Submitted to customs');
    expect(container.querySelector('.stage-track')).not.toHaveAttribute('data-hide-label');
  });

  it('hides the duplicate rail label when the page already shows a status chip', () => {
    const { container } = render(<StageTrack stage="in_transit" showStageLabel={false} />);
    expect(container.querySelector('.stage-track')).toHaveAttribute('data-hide-label');
  });

  it('renders the mobile carousel in stage order and marks the current stage', () => {
    const { container } = render(
      <StageTrack stage="duty_assessed" updatedLabel="1 hour ago" mobileCarousel />,
    );
    const cards = container.querySelectorAll('.stage-track__card');
    const names = Array.from(container.querySelectorAll('.stage-track__card-title')).map(
      (title) => title.textContent,
    );

    expect(names).toEqual([
      'Docs',
      'Submitted',
      'Duty assessed',
      'Duty paid',
      'Released',
      'In transit',
      'Delivered',
    ]);
    expect(cards).toHaveLength(7);
    expect(cards[2]).toHaveAttribute('aria-current', 'step');
    expect(cards[2]).toHaveAttribute('data-state', 'current');
    expect(container.querySelector('.stage-track__caption')).toHaveTextContent(
      'Updated 1 hour ago',
    );
  });

  it('animates only after a stage change', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<StageTrack stage="docs_received" />);
    expect(container.querySelector('.stage-track')).not.toHaveAttribute('data-animate');
    rerender(<StageTrack stage="submitted" />);
    expect(container.querySelector('.stage-track')).toHaveAttribute('data-animate');
    act(() => vi.advanceTimersByTime(500));
    expect(container.querySelector('.stage-track')).not.toHaveAttribute('data-animate');
  });

  it('keeps held cases explicit without pretending a customs decision happened', () => {
    const { container } = render(<StageTrack stage="on_hold" mobileCarousel />);
    expect(container.querySelector('.stage-track')).toHaveAttribute('data-held');
    expect(container.querySelector('.stage-track__caption')).toHaveTextContent('On hold');
    expect(container.querySelector('[aria-current="step"]')).not.toBeInTheDocument();
    expect(container.querySelector('.stage-track__card[aria-current="step"]')).toBeNull();
  });
});
