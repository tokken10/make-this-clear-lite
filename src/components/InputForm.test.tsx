// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import InputForm from './InputForm';
import { SidebarProvider } from '../contexts/SidebarContext';

// Ensure DOM is cleaned up between tests.
afterEach(cleanup);

// ---------------------------------------------------------------------------
// Test wrapper — supplies the SidebarContext that InputForm depends on
// ---------------------------------------------------------------------------

const sidebarValue = {
  isSidebarOpen: false,
  isSidebarCollapsed: true,
  dismissSidebar: vi.fn(),
};

function renderInputForm(props: Partial<Parameters<typeof InputForm>[0]> = {}) {
  const defaults = {
    onSubmit: vi.fn(),
    isLoading: false,
    onClear: vi.fn(),
    inputLabel: 'Text to Clarify',
    placeholder: 'Enter text here',
    buttonText: 'Clarify',
    loadingText: 'Clarifying...',
    showToneSelector: false, // keep tests simple by default
    showClearButton: true,
  };

  return render(
    <SidebarProvider value={sidebarValue}>
      <InputForm {...defaults} {...props} />
    </SidebarProvider>,
  );
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

describe('InputForm — rendering', () => {
  it('renders the input label', () => {
    renderInputForm({ inputLabel: 'My Label' });
    expect(screen.getByText('My Label')).toBeInTheDocument();
  });

  it('renders the textarea with the correct placeholder', () => {
    renderInputForm({ placeholder: 'Write something here' });
    expect(
      screen.getByPlaceholderText('Write something here'),
    ).toBeInTheDocument();
  });

  it('renders the submit button with the provided buttonText', () => {
    renderInputForm({ buttonText: 'Go' });
    expect(screen.getByRole('button', { name: 'Go' })).toBeInTheDocument();
  });

  it('shows the Attach button', () => {
    renderInputForm();
    expect(screen.getByRole('button', { name: /attach/i })).toBeInTheDocument();
  });

  it('shows a "Clear All" button when showClearButton is true', () => {
    renderInputForm({ showClearButton: true });
    expect(
      screen.getByRole('button', { name: /clear all/i }),
    ).toBeInTheDocument();
  });

  it('does not show a "Clear All" button when showClearButton is false', () => {
    renderInputForm({ showClearButton: false });
    expect(
      screen.queryByRole('button', { name: /clear all/i }),
    ).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Submit disabled state
// ---------------------------------------------------------------------------

describe('InputForm — submit disabled state', () => {
  it('disables the submit button when the textarea is empty', () => {
    renderInputForm();
    const submit = screen.getByRole('button', { name: 'Clarify' });
    expect(submit).toBeDisabled();
  });

  it('enables the submit button once the user types text', async () => {
    renderInputForm();
    const textarea = screen.getByRole('textbox');
    await userEvent.type(textarea, 'Some text to clarify');
    const submit = screen.getByRole('button', { name: 'Clarify' });
    expect(submit).toBeEnabled();
  });

  it('disables the submit button and textarea while isLoading is true', () => {
    renderInputForm({ isLoading: true });
    // While loading the button shows the loadingText
    expect(screen.getByText('Clarifying...')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeDisabled();
  });
});

// ---------------------------------------------------------------------------
// Submit behaviour
// ---------------------------------------------------------------------------

describe('InputForm — submit behaviour', () => {
  it('calls onSubmit with the entered text when the form is submitted', async () => {
    const onSubmit = vi.fn();
    renderInputForm({ onSubmit });

    const textarea = screen.getByRole('textbox');
    await userEvent.type(textarea, 'Hello world');

    const submit = screen.getByRole('button', { name: 'Clarify' });
    await userEvent.click(submit);

    expect(onSubmit).toHaveBeenCalledOnce();
    const [text] = onSubmit.mock.calls[0] as [string, string];
    expect(text).toBe('Hello world');
  });

  it('does not call onSubmit when textarea is empty', async () => {
    const onSubmit = vi.fn();
    renderInputForm({ onSubmit });

    const submit = screen.getByRole('button', { name: 'Clarify' });
    // button is disabled so a click should have no effect
    fireEvent.click(submit);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not call onSubmit when isLoading is true', () => {
    const onSubmit = vi.fn();
    renderInputForm({ onSubmit, isLoading: true });

    const form = document.querySelector('form')!;
    fireEvent.submit(form);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Clear behaviour
// ---------------------------------------------------------------------------

describe('InputForm — clear behaviour', () => {
  it('calls onClear when the "Clear All" button is clicked', async () => {
    const onClear = vi.fn();
    renderInputForm({ onClear });
    await userEvent.click(screen.getByRole('button', { name: /clear all/i }));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it('clears the textarea after the "Clear All" button is clicked', async () => {
    renderInputForm();
    const textarea = screen.getByRole('textbox');
    await userEvent.type(textarea, 'Some text');
    await userEvent.click(screen.getByRole('button', { name: /clear all/i }));
    expect((textarea as HTMLTextAreaElement).value).toBe('');
  });
});

// ---------------------------------------------------------------------------
// Character limit
// ---------------------------------------------------------------------------

describe('InputForm — character limit', () => {
  it('shows a character limit exceeded message when text is too long', () => {
    renderInputForm();
    const textarea = screen.getByRole('textbox');
    // MAX_INPUT_CHARACTERS is 10_000 — set value directly for performance
    fireEvent.change(textarea, { target: { value: 'a'.repeat(10_001) } });
    expect(screen.getByText(/character limit exceeded/i)).toBeInTheDocument();
  });

  it('disables the submit button when the character limit is exceeded', () => {
    renderInputForm();
    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'a'.repeat(10_001) } });
    expect(screen.getByRole('button', { name: 'Clarify' })).toBeDisabled();
  });
});

// ---------------------------------------------------------------------------
// Attachment validation notices
// ---------------------------------------------------------------------------

describe('InputForm — attachment validation notices', () => {
  it('shows an alert when a file with an unsupported extension is selected', async () => {
    renderInputForm();
    const fileInput = document.querySelector('input[type="file"]')!;
    const file = new File(['data'], 'archive.zip', {
      type: 'application/zip',
    });
    // Use fireEvent to trigger React's synthetic onChange on the hidden file input.
    Object.defineProperty(fileInput, 'files', {
      value: [file],
      configurable: true,
    });
    fireEvent.change(fileInput);
    expect(screen.getByRole('alert')).toHaveTextContent(
      /not a supported file type/i,
    );
  });

  it('shows an alert when a file exceeds the 10 MB limit', () => {
    renderInputForm();
    const fileInput = document.querySelector('input[type="file"]')!;
    // Create a file that is slightly over 10 MB
    const largeContent = 'x'.repeat(10 * 1024 * 1024 + 1);
    const file = new File([largeContent], 'big.txt', { type: 'text/plain' });
    Object.defineProperty(fileInput, 'files', {
      value: [file],
      configurable: true,
    });
    fireEvent.change(fileInput);
    expect(screen.getByRole('alert')).toHaveTextContent(/10 MB/i);
  });
});
