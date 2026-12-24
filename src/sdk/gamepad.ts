import './gamepad.css';

export type GamepadLayout = 'xbox' | 'playstation' | 'nintendo' | 'generic';

export type GamepadAction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'confirm'
  | 'back'
  | 'x'
  | 'y'
  | 'lb'
  | 'rb'
  | 'start'
  | 'select';

export interface GamepadStateSnapshot {
  connected: boolean;
  layout: GamepadLayout;
  id: string;
  stickX: number;
  stickY: number;
}

export type GamepadActionHandler = (
  action: GamepadAction,
  state: GamepadStateSnapshot,
) => boolean | void;

const REPEAT_DELAY_MS = 340;
const REPEAT_RATE_MS = 125;
const STICK_DEADZONE = 0.38;

const FOCUSABLE_SELECTOR = [
  'button:not([disabled]):not([aria-hidden="true"])',
  'a[href]:not([aria-hidden="true"])',
  'input:not([disabled]):not([type="hidden"])',
  '[role="button"]:not([aria-disabled="true"])',
  '[tabindex="0"]',
].join(',');

const MODAL_SELECTORS = [
  '[role="dialog"]',
  '.pg-overlay',
  '.ws-modal-backdrop',
  '.bb-modal-backdrop',
  '.tm-modal-backdrop',
  '.fm-modal-backdrop',
  '.fc-modal-backdrop',
  '.cc-modal-backdrop',
  '.bp-modal-backdrop',
  '.m2-modal-backdrop',
  '.br-modal-backdrop',
  '.st-modal-backdrop',
  '.pj-modal-backdrop',
  '.ws2-modal-backdrop',
];

export function detectGamepadLayout(id: string): GamepadLayout {
  const s = id.toLowerCase();
  if (
    s.includes('nintendo') ||
    s.includes('switch') ||
    s.includes('joy-con') ||
    s.includes('pro controller') ||
    s.includes('057e')
  ) {
    return 'nintendo';
  }
  if (
    s.includes('playstation') ||
    s.includes('dualsense') ||
    s.includes('dualshock') ||
    s.includes('wireless controller') ||
    s.includes('054c') ||
    s.includes('sony')
  ) {
    return 'playstation';
  }
  if (
    s.includes('xbox') ||
    s.includes('xinput') ||
    s.includes('045e') ||
    s.includes('steam') ||
    s.includes('backbone') ||
    s.includes('kishi')
  ) {
    return 'xbox';
  }
  return 'generic';
}

export function getLayoutGlyphs(layout: GamepadLayout): {
  name: string;
  confirm: string;
  back: string;
  x: string;
  y: string;
} {
  if (layout === 'playstation') {
    return { name: 'PlayStation', confirm: '✕', back: '○', x: '□', y: '△' };
  }
  if (layout === 'nintendo') {
    return { name: 'Switch', confirm: 'A', back: 'B', x: 'Y', y: 'X' };
  }
  if (layout === 'xbox') {
    return { name: 'Xbox', confirm: 'A', back: 'B', x: 'X', y: 'Y' };
  }
  return { name: 'Gamepad', confirm: 'A', back: 'B', x: 'X', y: 'Y' };
}

class UniversalGamepadManager {
  private rafId: number | null = null;
  private initialized = false;
  private handlers = new Set<GamepadActionHandler>();
  private backFallback: (() => boolean) | null = null;
  private prevPressed = new Map<GamepadAction, boolean>();
  private repeatAt = new Map<GamepadAction, number>();
  private focusedEl: HTMLElement | null = null;
  private hudEl: HTMLDivElement | null = null;
  private hudHideTimer: number | null = null;

  private state: GamepadStateSnapshot = {
    connected: false,
    layout: 'generic',
    id: '',
    stickX: 0,
    stickY: 0,
  };

  init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    window.addEventListener('gamepadconnected', this.onConnect);
    window.addEventListener('gamepaddisconnected', this.onDisconnect);
    window.addEventListener('pointerdown', this.onPointerActivity, { passive: true });

    // Expose a tiny debug/test hook for verifying controller flows
    (window as unknown as { __pgGamepad?: unknown }).__pgGamepad = {
      trigger: (action: GamepadAction) => this.dispatchAction(action),
      getState: () => ({ ...this.state }),
    };

    // Check if a controller is already connected before page load
    const pads = navigator.getGamepads?.() ?? [];
    for (const p of pads) {
      if (p && p.connected) {
        this.activatePad(p);
        break;
      }
    }
  }

  subscribe(handler: GamepadActionHandler): () => void {
    this.init();
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  setBackFallback(fn: (() => boolean) | null): void {
    this.backFallback = fn;
  }

  getState(): GamepadStateSnapshot {
    return { ...this.state };
  }

  private onPointerActivity = (): void => {
    document.documentElement.classList.remove('pg-gamepad-active');
    this.clearFocusMark();
  };

  private onConnect = (e: GamepadEvent): void => {
    this.activatePad(e.gamepad);
  };

  private onDisconnect = (): void => {
    const pads = navigator.getGamepads?.() ?? [];
    const next = Array.from(pads).find((p) => p && p.connected);
    if (next) {
      this.activatePad(next);
      return;
    }
    this.state = { connected: false, layout: 'generic', id: '', stickX: 0, stickY: 0 };
    document.documentElement.classList.remove('pg-gamepad-active');
    this.clearFocusMark();
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.showHud('Controller disconnected');
  };

  private activatePad(pad: Gamepad): void {
    const layout = detectGamepadLayout(pad.id || '');
    this.state = {
      connected: true,
      layout,
      id: pad.id || 'Gamepad',
      stickX: 0,
      stickY: 0,
    };
    const glyphs = getLayoutGlyphs(layout);
    this.showHud(`${glyphs.name} connected · ${glyphs.confirm} Select · ${glyphs.back} Back`);
    if (this.rafId === null) {
      this.rafId = window.requestAnimationFrame(this.poll);
    }
  }

  private showHud(text: string): void {
    if (!this.hudEl) {
      this.hudEl = document.createElement('div');
      this.hudEl.className = 'pg-gp-hud';
      this.hudEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(this.hudEl);
    }
    this.hudEl.textContent = text;
    this.hudEl.classList.add('is-visible');
    if (this.hudHideTimer !== null) window.clearTimeout(this.hudHideTimer);
    this.hudHideTimer = window.setTimeout(() => {
      this.hudEl?.classList.remove('is-visible');
      this.hudHideTimer = null;
    }, 2200);
  }

  private poll = (now: number): void => {
    const pads = navigator.getGamepads?.() ?? [];
    const pad = Array.from(pads).find((p) => p && p.connected);
    if (!pad) {
      this.rafId = null;
      return;
    }

    const layout = detectGamepadLayout(pad.id || '');
    const ax0 = pad.axes[0] ?? 0;
    const ax1 = pad.axes[1] ?? 0;
    // Some generic/Android HID controllers expose D-Pad on axes 6/7 or 9
    const hatX = pad.axes.length >= 8 ? (pad.axes[6] ?? 0) : 0;
    const hatY = pad.axes.length >= 8 ? (pad.axes[7] ?? 0) : 0;

    this.state.layout = layout;
    this.state.stickX = Math.abs(ax0) > 0.14 ? ax0 : 0;
    this.state.stickY = Math.abs(ax1) > 0.14 ? ax1 : 0;

    const btn = (i: number): boolean => Boolean(pad.buttons[i]?.pressed || (pad.buttons[i]?.value ?? 0) > 0.5);

    // Nintendo Switch physical right (button 1) = A/Confirm, bottom (button 0) = B/Back
    const isNintendo = layout === 'nintendo';
    const current: Record<GamepadAction, boolean> = {
      up: btn(12) || ax1 < -STICK_DEADZONE || hatY < -0.5,
      down: btn(13) || ax1 > STICK_DEADZONE || hatY > 0.5,
      left: btn(14) || ax0 < -STICK_DEADZONE || hatX < -0.5,
      right: btn(15) || ax0 > STICK_DEADZONE || hatX > 0.5,
      confirm: isNintendo ? btn(1) : btn(0),
      back: isNintendo ? btn(0) : btn(1),
      x: isNintendo ? btn(3) : btn(2),
      y: isNintendo ? btn(2) : btn(3),
      lb: btn(4),
      rb: btn(5),
      select: btn(8),
      start: btn(9),
    };

    const repeatable = new Set<GamepadAction>(['up', 'down', 'left', 'right']);

    (Object.keys(current) as GamepadAction[]).forEach((action) => {
      const pressed = current[action];
      const wasPressed = this.prevPressed.get(action) ?? false;

      if (pressed && !wasPressed) {
        this.dispatchAction(action);
        if (repeatable.has(action)) {
          this.repeatAt.set(action, now + REPEAT_DELAY_MS);
        }
      } else if (pressed && repeatable.has(action)) {
        const nextAt = this.repeatAt.get(action) ?? Infinity;
        if (now >= nextAt) {
          this.dispatchAction(action);
          this.repeatAt.set(action, now + REPEAT_RATE_MS);
        }
      } else if (!pressed) {
        this.repeatAt.delete(action);
      }

      this.prevPressed.set(action, pressed);
    });

    this.rafId = window.requestAnimationFrame(this.poll);
  };

  dispatchAction(action: GamepadAction): void {
    document.documentElement.classList.add('pg-gamepad-active');

    // 1. Let active game handler consume the action first (for canvas gameplay)
    for (const handler of Array.from(this.handlers).reverse()) {
      try {
        if (handler(action, this.getState()) === true) {
          return;
        }
      } catch (err) {
        console.error('[PocketGames Gamepad] handler error:', err);
      }
    }

    // 2. Universal DOM Spatial Navigation fallback (Home, Lobbies, Modals, Sliders, future games!)
    if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
      if (this.tryAdjustFocusedSlider(action)) return;
      this.moveFocus(action);
    } else if (action === 'confirm') {
      this.activateFocused();
    } else if (action === 'back') {
      this.handleUniversalBack();
    } else if (action === 'start') {
      const settingsBtn = this.getActiveScope().querySelector<HTMLElement>(
        '[data-act="settings"], [aria-label*="Settings" i]',
      );
      if (settingsBtn) {
        settingsBtn.click();
      }
    }
  }

  private getActiveScope(): HTMLElement {
    for (let i = MODAL_SELECTORS.length - 1; i >= 0; i--) {
      const matches = document.querySelectorAll<HTMLElement>(MODAL_SELECTORS[i]);
      for (let j = matches.length - 1; j >= 0; j--) {
        const el = matches[j];
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) return el;
      }
    }
    return document.body;
  }

  private getFocusableElements(scope: HTMLElement): HTMLElement[] {
    const raw = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    return raw.filter((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return false;
      const style = window.getComputedStyle(el);
      return style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0.05;
    });
  }

  private clearFocusMark(): void {
    if (this.focusedEl) {
      this.focusedEl.removeAttribute('data-gp-focus');
      this.focusedEl = null;
    }
  }

  private setFocus(el: HTMLElement): void {
    this.clearFocusMark();
    this.focusedEl = el;
    el.setAttribute('data-gp-focus', '1');
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }

  private tryAdjustFocusedSlider(dir: 'up' | 'down' | 'left' | 'right'): boolean {
    if (dir !== 'left' && dir !== 'right') return false;
    const el = this.focusedEl ?? (document.activeElement as HTMLElement | null);
    if (!el || el.tagName !== 'INPUT' || (el as HTMLInputElement).type !== 'range') return false;
    const input = el as HTMLInputElement;
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const step = Math.max(1, Number(input.step || 5));
    const delta = dir === 'right' ? Math.max(step, 5) : -Math.max(step, 5);
    const next = Math.max(min, Math.min(max, Number(input.value) + delta));
    input.value = String(next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  private moveFocus(dir: 'up' | 'down' | 'left' | 'right'): void {
    const scope = this.getActiveScope();
    const candidates = this.getFocusableElements(scope);
    if (candidates.length === 0) return;

    const current =
      this.focusedEl && scope.contains(this.focusedEl) && candidates.includes(this.focusedEl)
        ? this.focusedEl
        : candidates.includes(document.activeElement as HTMLElement)
          ? (document.activeElement as HTMLElement)
          : null;

    if (!current) {
      // Pick prominent CTA or first element
      const preferred =
        candidates.find((c) => /play-cta|cta-primary|btn-primary/i.test(c.className)) ?? candidates[0];
      this.setFocus(preferred);
      return;
    }

    const cr = current.getBoundingClientRect();
    const cx = cr.left + cr.width / 2;
    const cy = cr.top + cr.height / 2;

    let best: HTMLElement | null = null;
    let bestScore = Infinity;

    for (const el of candidates) {
      if (el === current) continue;
      const r = el.getBoundingClientRect();
      const ex = r.left + r.width / 2;
      const ey = r.top + r.height / 2;
      const dx = ex - cx;
      const dy = ey - cy;

      let primary = 0;
      let secondary = 0;
      if (dir === 'right') {
        if (dx <= 4) continue;
        primary = dx;
        secondary = Math.abs(dy);
      } else if (dir === 'left') {
        if (dx >= -4) continue;
        primary = -dx;
        secondary = Math.abs(dy);
      } else if (dir === 'down') {
        if (dy <= 4) continue;
        primary = dy;
        secondary = Math.abs(dx);
      } else {
        if (dy >= -4) continue;
        primary = -dy;
        secondary = Math.abs(dx);
      }

      const score = primary + secondary * 2.4;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    if (best) {
      this.setFocus(best);
    }
  }

  private activateFocused(): void {
    const scope = this.getActiveScope();
    const candidates = this.getFocusableElements(scope);
    if (candidates.length === 0) return;

    const target =
      this.focusedEl && scope.contains(this.focusedEl) && candidates.includes(this.focusedEl)
        ? this.focusedEl
        : candidates.find((c) => /play-cta|cta-primary|btn-primary/i.test(c.className)) ?? candidates[0];

    this.setFocus(target);
    target.click();
  }

  private handleUniversalBack(): void {
    const scope = this.getActiveScope();
    // 1. If a modal is open, click its close button
    if (scope !== document.body) {
      const closeBtn = scope.querySelector<HTMLElement>(
        '[data-close], .pg-btn-primary, [aria-label*="Close" i]',
      );
      if (closeBtn) {
        closeBtn.click();
        return;
      }
    }
    // 2. Otherwise delegate to active game/shell back handler
    if (this.backFallback?.()) return;
    // 3. Fallback: click a visible Back/Home/Hub button
    const backBtn = document.querySelector<HTMLElement>(
      '[data-act="home"], [data-act="hub"], [aria-label*="Back" i]',
    );
    if (backBtn) backBtn.click();
  }
}

export const gamepadManager = new UniversalGamepadManager();
