export interface InputCallbacks {
  onRestart: () => void;
  onTogglePause: () => void;
  onCycleWeather: () => void;
  onAnyInteraction: () => void;
}

/**
 * Unified zero-allocation desktop + touch input handler.
 * Desktop: A/D or Arrows (carve), W/Up (tuck), S/Down (hockey-stop), Space (jump), R (restart), L (weather), Esc (pause).
 * Touch: Hold left/right half to steer, swipe up to jump, swipe down to brake.
 */
export class InputController {
  public steer = 0; // -1 left .. +1 right
  public tuck = false;
  public brake = false;
  public jumpQueued = false;

  private keys = new Set<string>();
  private touchSteer = 0;
  private touchBrakeTimer = 0;
  private activeTouches = new Map<
    number,
    { startX: number; startY: number; curX: number; curY: number; swiped: boolean }
  >();
  private callbacks: InputCallbacks;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundTouchStart: (e: TouchEvent) => void;
  private boundTouchMove: (e: TouchEvent) => void;
  private boundTouchEnd: (e: TouchEvent) => void;

  constructor(target: HTMLElement, callbacks: InputCallbacks) {
    this.callbacks = callbacks;

    this.boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
    this.boundKeyUp = (e: KeyboardEvent) => this.handleKeyUp(e);
    this.boundBlur = () => this.resetAll();
    this.boundTouchStart = (e: TouchEvent) => this.handleTouchStart(e);
    this.boundTouchMove = (e: TouchEvent) => this.handleTouchMove(e);
    this.boundTouchEnd = (e: TouchEvent) => this.handleTouchEnd(e);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);

    target.addEventListener('touchstart', this.boundTouchStart, { passive: false });
    target.addEventListener('touchmove', this.boundTouchMove, { passive: false });
    target.addEventListener('touchend', this.boundTouchEnd, { passive: false });
    target.addEventListener('touchcancel', this.boundTouchEnd, { passive: false });
  }

  public update(dt: number): void {
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const keySteer = (right ? 1 : 0) - (left ? 1 : 0);

    if (this.touchBrakeTimer > 0) {
      this.touchBrakeTimer = Math.max(0, this.touchBrakeTimer - dt);
    }

    this.steer = keySteer !== 0 ? keySteer : this.touchSteer;
    this.tuck = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    this.brake =
      this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchBrakeTimer > 0;
  }

  public consumeJump(): boolean {
    if (this.jumpQueued) {
      this.jumpQueued = false;
      return true;
    }
    return false;
  }

  public resetAll(): void {
    this.keys.clear();
    this.activeTouches.clear();
    this.touchSteer = 0;
    this.touchBrakeTimer = 0;
    this.steer = 0;
    this.tuck = false;
    this.brake = false;
    this.jumpQueued = false;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    // Allow sliders/inputs in pause menu to work normally
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      if (e.code === 'Escape') {
        this.callbacks.onTogglePause();
      }
      return;
    }

    this.callbacks.onAnyInteraction();

    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (e.code === 'Space') {
        this.jumpQueued = true;
      } else if (e.code === 'KeyR') {
        this.callbacks.onRestart();
      } else if (e.code === 'KeyL') {
        this.callbacks.onCycleWeather();
      } else if (e.code === 'Escape') {
        this.callbacks.onTogglePause();
      }
    }

    this.keys.add(e.code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleTouchStart(e: TouchEvent): void {
    // Don't hijack touches on UI buttons/sliders
    const el = e.target as HTMLElement | null;
    if (el && el.closest('button, input, label, .ui-interactive')) return;

    e.preventDefault();
    this.callbacks.onAnyInteraction();

    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      this.activeTouches.set(t.identifier, {
        startX: t.clientX,
        startY: t.clientY,
        curX: t.clientX,
        curY: t.clientY,
        swiped: false,
      });
    }
    this.recomputeTouchSteer();
  }

  private handleTouchMove(e: TouchEvent): void {
    if (this.activeTouches.size === 0) return;
    e.preventDefault();

    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const rec = this.activeTouches.get(t.identifier);
      if (!rec) continue;
      rec.curX = t.clientX;
      rec.curY = t.clientY;

      const dy = rec.curY - rec.startY;
      if (!rec.swiped && Math.abs(dy) > 42) {
        if (dy < -42) {
          this.jumpQueued = true;
          rec.swiped = true;
        } else if (dy > 42) {
          this.touchBrakeTimer = 0.55;
          rec.swiped = true;
        }
      }
    }
    this.recomputeTouchSteer();
  }

  private handleTouchEnd(e: TouchEvent): void {
    for (let i = 0; i < e.changedTouches.length; i++) {
      this.activeTouches.delete(e.changedTouches[i].identifier);
    }
    this.recomputeTouchSteer();
  }

  private recomputeTouchSteer(): void {
    if (this.activeTouches.size === 0) {
      this.touchSteer = 0;
      return;
    }
    const halfW = window.innerWidth * 0.5;
    let sum = 0;
    for (const rec of this.activeTouches.values()) {
      sum += rec.curX < halfW ? -1 : 1;
    }
    this.touchSteer = sum < 0 ? -1 : sum > 0 ? 1 : 0;
  }

  public dispose(target: HTMLElement): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    target.removeEventListener('touchstart', this.boundTouchStart);
    target.removeEventListener('touchmove', this.boundTouchMove);
    target.removeEventListener('touchend', this.boundTouchEnd);
    target.removeEventListener('touchcancel', this.boundTouchEnd);
  }
}
