'use client';

import type { InputDevice } from '@/lib/store';

export interface InputManagerCallbacks {
  onDeviceChange: (device: InputDevice) => void;
  onTogglePause: () => void;
  onOpenFastTravel: () => void;
  onPointerCoords?: (x: number, y: number) => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * Unified input listener for Keyboard, Mouse, Touch, and Gamepad API.
 * - Strictly preserves Tab for WCAG keyboard focus traversal (never hijacks Tab).
 * - Esc / Gamepad Start toggles Pause Menu.
 * - `/` (outside inputs) and `Ctrl+K` / `Cmd+K` open Fast Travel.
 */
export function createInputManager(callbacks: InputManagerCallbacks): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  let gamepadRaf = 0;
  let prevStartPressed = false;
  let prevSelectPressed = false;

  const handleKeyDown = (event: KeyboardEvent) => {
    callbacks.onDeviceChange('keyboard');

    // Ctrl+K or Cmd+K opens Fast Travel
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      callbacks.onOpenFastTravel();
      return;
    }

    // Do not intercept typing inside form fields
    if (isEditableElement(event.target)) {
      return;
    }

    // `/` opens Fast Travel (keep Tab strictly for WCAG focus traversal!)
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      callbacks.onOpenFastTravel();
      return;
    }

    // Escape toggles Pause Menu only when no native modal dialog is already handling Escape
    if (event.key === 'Escape') {
      const openDialog = document.querySelector('dialog[open]');
      if (!openDialog) {
        event.preventDefault();
        callbacks.onTogglePause();
      }
    }
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      callbacks.onDeviceChange('touch');
    } else if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
      callbacks.onDeviceChange('mouse');
    }
    if (callbacks.onPointerCoords) {
      callbacks.onPointerCoords(event.clientX, event.clientY);
    }
  };

  const handleTouchStart = () => {
    callbacks.onDeviceChange('touch');
  };

  const pollGamepads = () => {
    if (typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        if (!pad) continue;
        const anyActive =
          pad.buttons.some((b) => b.pressed) ||
          pad.axes.some((a) => Math.abs(a) > 0.25);
        if (anyActive) {
          callbacks.onDeviceChange('gamepad');
        }

        // Standard Gamepad mapping: button 9 = Start, button 8 = Select/Back
        const startPressed = Boolean(pad.buttons[9]?.pressed);
        const selectPressed = Boolean(pad.buttons[8]?.pressed);

        if (startPressed && !prevStartPressed) {
          callbacks.onTogglePause();
        }
        if (selectPressed && !prevSelectPressed) {
          callbacks.onOpenFastTravel();
        }
        prevStartPressed = startPressed;
        prevSelectPressed = selectPressed;
      }
    }
    gamepadRaf = window.requestAnimationFrame(pollGamepads);
  };

  const handleGamepadConnected = () => {
    callbacks.onDeviceChange('gamepad');
    if (!gamepadRaf) {
      gamepadRaf = window.requestAnimationFrame(pollGamepads);
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  window.addEventListener('touchstart', handleTouchStart, { passive: true });
  window.addEventListener('gamepadconnected', handleGamepadConnected);

  // If a gamepad is already connected on load, start polling
  if (
    typeof navigator.getGamepads === 'function' &&
    Array.from(navigator.getGamepads()).some(Boolean)
  ) {
    gamepadRaf = window.requestAnimationFrame(pollGamepads);
  }

  return () => {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('touchstart', handleTouchStart);
    window.removeEventListener('gamepadconnected', handleGamepadConnected);
    if (gamepadRaf) {
      window.cancelAnimationFrame(gamepadRaf);
    }
  };
}
