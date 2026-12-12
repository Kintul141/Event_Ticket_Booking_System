// Unit tests for accessible UI primitives, Modal focus trap/Esc, ConfirmDialog, and ToastProvider.
import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  EventCardSkeleton,
  Input,
  Modal,
  Select,
} from '../index';
import { ToastProvider, useToast } from '../../../context/ToastContext';

function ToastTester() {
  const toast = useToast();
  return (
    <div>
      <button type="button" onClick={() => toast.success('Booking confirmed!')}>
        Trigger Success
      </button>
      <button type="button" onClick={() => toast.error('Sold out!')}>
        Trigger Error
      </button>
    </div>
  );
}

function ModalHarness({ onClose }: { onClose: () => void }) {
  return (
    <Modal isOpen title="Sample Modal" onClose={onClose}>
      <button type="button">First Focusable</button>
      <button type="button">Last Focusable</button>
    </Modal>
  );
}

describe('Reusable UI Kit', () => {
  it('disables Button when loading and prevents clicks', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(
      <Button isLoading onClick={handleClick}>
        Save
      </Button>
    );

    const button = screen.getByRole('button', { name: /save/i });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('associates labels and error messages on Input and Select', () => {
    render(
      <div>
        <Input label="Email" error="Email is required" />
        <Select
          label="Category"
          placeholder="Select category"
          options={[{ value: 'concert', label: 'Concert' }]}
          error="Category is required"
        />
      </div>
    );

    const emailInput = screen.getByLabelText('Email');
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Email is required')).toBeInTheDocument();

    const categorySelect = screen.getByLabelText('Category');
    expect(categorySelect).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Category is required')).toBeInTheDocument();
  });

  it('closes Modal on Escape key and traps Tab focus inside the dialog', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(<ModalHarness onClose={onClose} />);

    const dialog = screen.getByRole('dialog', { name: 'Sample Modal' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    const closeBtn = screen.getByRole('button', { name: 'Close modal' });
    const firstBtn = screen.getByRole('button', { name: 'First Focusable' });
    const lastBtn = screen.getByRole('button', { name: 'Last Focusable' });

    expect(closeBtn).toHaveFocus();

    await user.tab();
    expect(firstBtn).toHaveFocus();

    await user.tab();
    expect(lastBtn).toHaveFocus();

    await user.tab();
    expect(closeBtn).toHaveFocus();

    await user.tab({ shift: true });
    expect(lastBtn).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders ConfirmDialog and triggers confirm/cancel callbacks', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <ConfirmDialog
        isOpen
        title="Cancel Booking"
        message="Are you sure?"
        confirmLabel="Yes, Cancel"
        onConfirm={onConfirm}
        onClose={onClose}
      />
    );

    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Yes, Cancel' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('renders Badge, EmptyState, and EventCardSkeleton cleanly', () => {
    render(
      <div>
        <Badge variant="concert">concert</Badge>
        <EmptyState title="No events" description="Try adjusting filters" />
        <EventCardSkeleton />
      </div>
    );

    expect(screen.getByText('concert')).toHaveClass('bg-violet-100');
    expect(screen.getByText('No events')).toBeInTheDocument();
    expect(screen.getByTestId('event-card-skeleton')).toBeInTheDocument();
  });

  it('displays toasts, allows manual dismiss, and auto-dismisses after timeout', () => {
    vi.useFakeTimers();

    render(
      <ToastProvider>
        <ToastTester />
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Success' }));
    expect(screen.getByText('Booking confirmed!')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(4100);
    });
    expect(screen.queryByText('Booking confirmed!')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Error' }));
    expect(screen.getByText('Sold out!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByText('Sold out!')).not.toBeInTheDocument();

    vi.useRealTimers();
  });

  it('restores focus to trigger element when Modal closes', async () => {
    const user = userEvent.setup();

    function ToggleModal() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Open Dialog
          </button>
          <Modal isOpen={open} onClose={() => setOpen(false)} title="Dialog">
            <p>Body</p>
          </Modal>
        </div>
      );
    }

    render(<ToggleModal />);
    const trigger = screen.getByRole('button', { name: 'Open Dialog' });
    await user.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
