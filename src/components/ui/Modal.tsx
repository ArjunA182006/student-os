'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button, IconButton } from './Button';
import { cx } from './cx';

export interface ModalProps {
  open: boolean;
  /** Called on Escape, a backdrop click and the close button. */
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  /** Stays visible below the scrolling content. */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Off for long forms, where a stray tap outside would lose input. */
  closeOnBackdrop?: boolean;
  role?: 'dialog' | 'alertdialog';
}

const SIZE = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-3xl' };

/**
 * Bottom sheet on phones, centred dialog from `sm` up. Built on <dialog>, which provides the focus
 * trap, Escape handling and focus return. Children unmount on close, so state kept inside a child
 * component resets. Put `data-autofocus` on the field that should get focus first.
 */
export function Modal({
  open, onClose, title, description, children, footer, size = 'md', closeOnBackdrop = true, role = 'dialog',
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    } else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-desc` : undefined}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return; // e.g. a file picker inside the dialog
        e.preventDefault();
        onClose();
      }}
      onClose={(e) => {
        if (open && e.target === e.currentTarget) onClose();
      }}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
      className={cx(
        'mx-auto mb-0 mt-auto w-full max-w-full overflow-hidden rounded-t-card surface-floating bg-card p-0 text-ink backdrop:bg-black/65 sm:my-auto sm:rounded-card',
        SIZE[size],
      )}
    >
      {open && (
        <div className="flex max-h-[88dvh] flex-col">
          <header className="flex items-start gap-3 border-b border-line py-3 pl-5 pr-3">
            <div className="min-w-0 flex-1 py-2">
              <h2 id={`${id}-title`} className="text-base font-semibold">{title}</h2>
              {description && <div id={`${id}-desc`} className="mt-1 text-sm text-muted">{description}</div>}
            </div>
            <IconButton icon={X} label="Close" onClick={onClose} />
          </header>
          {children && <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>}
          {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 pt-3">{footer}</footer>}
          <div className={cx('shrink-0 pb-[env(safe-area-inset-bottom)]', footer ? 'mb-3' : undefined)} />
        </div>
      )}
    </dialog>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  /** Runs, then the dialog closes. */
  onConfirm: () => void;
  title: string;
  /** Say what will happen, e.g. what gets deleted. */
  description: ReactNode;
  /** A verb: 'Delete course'. */
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'INT';
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, description, confirmLabel, cancelLabel = 'Cancel', tone = 'danger',
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      role="alertdialog"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{cancelLabel}</Button>
          <Button
            variant="primary"
            tone={tone}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
