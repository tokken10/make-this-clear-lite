// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import OutputPanel from './OutputPanel';
import type { ResponseHistoryEntry } from '../lib/responseHistory';

// Ensure DOM is cleaned up between tests.
afterEach(cleanup);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderOutputPanel(
  props: Partial<Parameters<typeof OutputPanel>[0]> = {},
) {
  const defaults = {
    outputText: '',
    originalText: '',
    error: null,
    errorCode: null,
    requestId: null,
    isLoading: false,
    responseHistory: [] as ResponseHistoryEntry[],
    outputTitle: 'Clarified Text',
    errorHeading: 'Error occurred',
    isVisible: true,
  };

  return render(<OutputPanel {...defaults} {...props} />);
}

// ---------------------------------------------------------------------------
// Visibility
// ---------------------------------------------------------------------------

describe('OutputPanel — visibility', () => {
  it('renders nothing when isVisible is false', () => {
    const { container } = renderOutputPanel({ isVisible: false });
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when there is no output, no error, and not loading', () => {
    const { container } = renderOutputPanel({
      outputText: '',
      error: null,
      isLoading: false,
    });
    expect(container).toBeEmptyDOMElement();
  });
});

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

describe('OutputPanel — loading state', () => {
  it('renders a loading skeleton when isLoading is true', () => {
    const { container } = renderOutputPanel({ isLoading: true });
    const animated = container.querySelector('.animate-pulse');
    expect(animated).toBeInTheDocument();
  });

  it('does not render the output title while loading', () => {
    renderOutputPanel({ isLoading: true, outputTitle: 'My Output' });
    expect(screen.queryByText('My Output')).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Error state
// ---------------------------------------------------------------------------

describe('OutputPanel — error state', () => {
  it('renders the error message when error is provided', () => {
    renderOutputPanel({ error: 'Something went wrong.' });
    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
  });

  it('renders the custom errorHeading', () => {
    renderOutputPanel({
      error: 'Oops.',
      errorHeading: 'Custom Error Heading',
    });
    expect(screen.getByText('Custom Error Heading')).toBeInTheDocument();
  });

  it('renders a "Try Again" button when onRetry is provided', () => {
    renderOutputPanel({
      error: 'Failed.',
      onRetry: vi.fn(),
    });
    expect(
      screen.getByRole('button', { name: /try again/i }),
    ).toBeInTheDocument();
  });

  it('does not render a "Try Again" button when onRetry is not provided', () => {
    renderOutputPanel({ error: 'Failed.' });
    expect(
      screen.queryByRole('button', { name: /try again/i }),
    ).not.toBeInTheDocument();
  });

  it('calls onRetry when the "Try Again" button is clicked', async () => {
    const onRetry = vi.fn();
    renderOutputPanel({ error: 'Failed.', onRetry });
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  // Regression: empty response error
  it('renders an error for the NO_RESPONSE code', () => {
    renderOutputPanel({
      error: 'No response received from the Clarify API.',
      errorCode: 'NO_RESPONSE',
    });
    expect(screen.getByText(/no response received/i)).toBeInTheDocument();
  });

  // Regression: network failure error
  it('renders an error for the NETWORK_ERROR code', () => {
    renderOutputPanel({
      error: 'Unable to connect to the Clarify API.',
      errorCode: 'NETWORK_ERROR',
    });
    expect(screen.getByText(/unable to connect/i)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Success state — output text
// ---------------------------------------------------------------------------

describe('OutputPanel — success state', () => {
  it('renders the outputTitle when output is present', () => {
    renderOutputPanel({
      outputText: 'This is the clarified text.',
      responseHistory: [{ id: 'r-1', text: 'This is the clarified text.' }],
      outputTitle: 'Clarified Text',
    });
    expect(screen.getByText('Clarified Text')).toBeInTheDocument();
  });

  it('renders the output text', () => {
    renderOutputPanel({
      outputText: 'The clarified result.',
      responseHistory: [{ id: 'r-1', text: 'The clarified result.' }],
    });
    expect(screen.getByText('The clarified result.')).toBeInTheDocument();
  });

  it('renders a "Dismiss output box" button when onDismiss is provided', () => {
    renderOutputPanel({
      outputText: 'Done.',
      responseHistory: [{ id: 'r-1', text: 'Done.' }],
      onDismiss: vi.fn(),
    });
    expect(
      screen.getByRole('button', { name: /dismiss output box/i }),
    ).toBeInTheDocument();
  });

  it('calls onDismiss when the dismiss button is clicked', async () => {
    const onDismiss = vi.fn();
    renderOutputPanel({
      outputText: 'Done.',
      responseHistory: [{ id: 'r-1', text: 'Done.' }],
      onDismiss,
    });
    await userEvent.click(
      screen.getByRole('button', { name: /dismiss output box/i }),
    );
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('does not render a dismiss button when onDismiss is not provided', () => {
    renderOutputPanel({
      outputText: 'Done.',
      responseHistory: [{ id: 'r-1', text: 'Done.' }],
    });
    expect(
      screen.queryByRole('button', { name: /dismiss output box/i }),
    ).not.toBeInTheDocument();
  });

  it('renders an edit button for the output', () => {
    renderOutputPanel({
      outputText: 'Editable output.',
      responseHistory: [{ id: 'r-1', text: 'Editable output.' }],
    });
    expect(
      screen.getByRole('button', { name: /edit text/i }),
    ).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Response history — multiple responses
// ---------------------------------------------------------------------------

describe('OutputPanel — response history', () => {
  it('renders the first (newest) response text when multiple history entries exist', () => {
    renderOutputPanel({
      outputText: 'Response 2',
      responseHistory: [
        { id: 'r-2', text: 'Response 2' },
        { id: 'r-1', text: 'Response 1' },
      ],
    });
    expect(screen.getByText('Response 2')).toBeInTheDocument();
  });
});
