import { useEffect, useRef } from 'react';

let openModals = 0;

/**
 * Shared behaviour for every dialog: Escape closes it, the page behind stops scrolling,
 * focus moves into the dialog and returns to the element that opened it.
 */
export function useModalBehavior<T extends HTMLElement = HTMLDivElement>(isOpen: boolean, onClose: () => void) {
  const dialogRef = useRef<T>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    openModals += 1;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const dialogs = document.querySelectorAll('[data-estudy-dialog]');
      // Only the top-most dialog reacts.
      if (dialogs.length && dialogs[dialogs.length - 1] !== dialogRef.current) return;
      event.stopPropagation();
      onCloseRef.current();
    };
    document.addEventListener('keydown', onKeyDown);

    const frame = requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (dialog && !dialog.contains(document.activeElement)) {
        dialog.focus({ preventScroll: true });
      }
    });

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      openModals -= 1;
      if (openModals === 0) document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  return {
    ref: dialogRef,
    role: 'dialog' as const,
    'aria-modal': true,
    tabIndex: -1,
    'data-estudy-dialog': '',
  };
}
