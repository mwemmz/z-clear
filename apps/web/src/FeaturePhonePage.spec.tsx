import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { FeaturePhonePage, ZamtelAgentCheckPage } from './pages/FeaturePhonePage';
import { buildUssdSession, USSD_SAMPLE_CASE } from './ussdSession';

describe('feature-phone simulations', () => {
  it('uses a data-driven USSD script', () => {
    const script = buildUssdSession(USSD_SAMPLE_CASE);
    expect(script).toContain('ZCLR-2041. Stage 3 of 7: Waiting on valuation.');
    expect(script).toContain('Next: review agency invoice. Amount: K450.00 (agency invoice).');
  });

  it('walks the scripted dial-pad session, queues an SMS copy, and resets on End', () => {
    render(
      <MemoryRouter>
        <FeaturePhonePage />
      </MemoryRouter>,
    );
    expect(screen.getByText('Simulated USSD. No live Zamtel integration.')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Key / })).toHaveLength(12);
    for (const key of '*384*CASE#') {
      fireEvent.keyDown(window, { key });
    }
    expect(screen.getByTestId('dialled')).toHaveTextContent('*384*CASE#');
    fireEvent.click(screen.getByRole('button', { name: 'Send USSD' }));
    expect(screen.getByText('Portlink. Enter case reference:')).toBeInTheDocument();
    expect(screen.getByText(/ZCLR-2041\. Stage 3 of 7/)).toBeInTheDocument();
    expect(screen.getByText(/Reply 1 for SMS copy/)).toBeInTheDocument();
    expect(screen.getByText('Simulated USSD. No live Zamtel integration.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Key 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByTestId('dialled')).toHaveTextContent('Reply 1, 2 or 0');
    expect(
      screen.getByText('Reply 1 for SMS copy, 2 for agent counter, 0 to end.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Key 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send USSD' }));
    expect(screen.getByText(/SMS queued to \+260 97 000 0001\. Simulated\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'End USSD session' }));
    expect(screen.getByText('Enter shortcode')).toBeInTheDocument();
    expect(screen.getByText('Dial *384*CASE# to start.')).toBeInTheDocument();
  });

  it('validates and renders the agent-assisted status check honestly', () => {
    render(
      <MemoryRouter>
        <ZamtelAgentCheckPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByText(
        /Same agent who registers your SIM\. Simulated\. No live Zamtel integration\./,
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Check status' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter an NRC and case reference.');
    fireEvent.change(screen.getByLabelText('NRC'), { target: { value: '123456/78/1' } });
    fireEvent.change(screen.getByLabelText('Case reference'), { target: { value: 'ZCLR-2041' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check status' }));
    expect(screen.getByText(/Stage 3 of 7: Waiting on valuation/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Queue SMS receipt' }));
    expect(screen.getByRole('status')).toHaveTextContent('No SMS was sent.');
  });
});
