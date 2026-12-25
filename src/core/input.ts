import { clamp } from './rng';

export interface InputCallbacks {
  onRestart: () => void;
  onTogglePause: () => void;
  onCycleWeather: () => void;
  onAnyInteraction: () => void;
  onFirstTouch?: () => void;
}

interface TouchTracker {
  id: number;
  startX: number;
  startY: number;
  anchorX: number;
  anchorY: number;
  curX: number;
  curY: number;
  prevY: number;
  startTime: number;
  prevTime: number;
  flickConsumed: boolean;
}

/**
 * Unified zero-allocation Desktop + Buttonless Single-Finger Mobile Gesture input controller.
 *
 * Desktop:
 * - A/D or Arrows: Carving
 * - W/Up: Aerodynamic tuck
 * - S/Down: Hockey-stop braking
 * - Space: Jump / Ollie
 * - R: Instant restart | L: Weather cycle | Esc: Pause
 *
 * Mobile (100% Buttonless whole-screen gestures):
 * - Touch anywhere + slide Left/Right: Proportional carving edge angle with soft deadzone & smart floating anchor
 * - Slide smoothly UP & hold: Proportional aerodynamic tuck (return to center to stand upright)
 * - Pull DOWN: Proportional braking -> full sideways hockey-stop with snow wall
 * - Sharp fast upward FLICK (dy/dt velocity check) OR Second-Finger TAP: Conflict-free Jump / Ollie
 */
export class InputController {
  public steer = 0; // -1 left .. +1 right
  public tuckAmount = 0; // 0..1 analog aerodynamic tuck
  public brakeAmount = 0; // 0..1 analog braking / hockey-stop
  public tuck = false;
  public brake = false;
  public jumpQueued = false;

  public touchSensitivity = 1.0; // 0.6 .. 1.6
  public readonly isTouchDevice: boolean;

  private readonly keys = new Set<string>();
  private readonly touches = new Map<number, TouchTracker>();
  private primaryTouchId: number | null = null;
  private touchSteer = 0;
  private touchTuck = 0;
  private touchBrake = 0;
  private tuckSuppressTimer = 0;
  private hasTriggeredFirstTouch = false;

  private readonly callbacks: InputCallbacks;
  private readonly boundKeyDown: (e: KeyboardEvent) => void;
  private readonly boundKeyUp: (e: KeyboardEvent) => void;
  private readonly boundBlur: () => void;
  private readonly boundTouchStart: (e: TouchEvent) => void;
  private readonly boundTouchMove: (e: TouchEvent) => void;
  private readonly boundTouchEnd: (e: TouchEvent) => void;

  constructor(target: HTMLElement, callbacks: InputCallbacks) {
    this.callbacks = callbacks;
    this.isTouchDevice =
      'ontouchstart' in window ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);

    this.boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
    this.boundKeyUp = (e: KeyboardEvent) => this.handleKeyUp(e);
    this.boundBlur = () => this.resetAll();
    this.boundTouchStart = (e: TouchEvent) => this.handleTouchStart(e);
    this.boundTouchMove = (e: TouchEvent) => this.handleTouchMove(e);
    this.boundTouchEnd = (e: TouchEvent) => this.handleTouchEnd(e);

    window.addEventListener('keydown', this.boundKeyDown, true);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);

    target.addEventListener('touchstart', this.boundTouchStart, { passive: false });
    target.addEventListener('touchmove', this.boundTouchMove, { passive: false });
    target.addEventListener('touchend', this.boundTouchEnd, { passive: false });
    target.addEventListener('touchcancel', this.boundTouchEnd, { passive: false });
  }

  public update(dt: number): void {
    if (this.tuckSuppressTimer > 0) {
      this.tuckSuppressTimer = Math.max(0, this.tuckSuppressTimer - dt);
    }

    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const keySteer = (right ? 1 : 0) - (left ? 1 : 0);

    const keyTuck = this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;
    const keyBrake = this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0;

    this.steer = keySteer !== 0 ? keySteer : this.touchSteer;
    this.tuckAmount = keyTuck > 0 ? 1 : this.tuckSuppressTimer > 0 ? 0 : this.touchTuck;
    this.brakeAmount = keyBrake > 0 ? 1 : this.touchBrake;
    this.tuck = this.tuckAmount > 0.22;
    this.brake = this.brakeAmount > 0.18;
  }

  public consumeJump(): boolean {
    if (this.jumpQueued) {
      this.jumpQueued = false;
      return true;
    }
    return false;
  }

  public haptic(pattern: number | number[]): void {
    if (!this.isTouchDevice) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore browser permission/policy rejections
    }
  }

  public resetAll(): void {
    this.keys.clear();
    this.touches.clear();
    this.primaryTouchId = null;
    this.touchSteer = 0;
    this.touchTuck = 0;
    this.touchBrake = 0;
    this.tuckSuppressTimer = 0;
    this.steer = 0;
    this.tuckAmount = 0;
    this.brakeAmount = 0;
    this.tuck = false;
    this.brake = false;
    this.jumpQueued = false;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const isEsc = e.code === 'Escape' || e.key === 'Escape';
    const isPauseKey = isEsc || e.code === 'KeyP';
    const tag = (e.target as HTMLElement | null)?.tagName;
    if ((tag === 'BUTTON' || tag === 'SUMMARY') && (e.code === 'Space' || e.key === ' ')) return;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      if (isEsc && !e.repeat) {
        e.preventDefault();
        this.callbacks.onTogglePause();
      }
      return;
    }

    this.callbacks.onAnyInteraction();

    if (
      isEsc ||
      e.code === 'Space' ||
      e.key === ' ' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (e.code === 'Space' || e.key === ' ') {
        this.jumpQueued = true;
      } else if (e.code === 'KeyR' || e.key === 'r' || e.key === 'R') {
        this.callbacks.onRestart();
      } else if (e.code === 'KeyL' || e.key === 'l' || e.key === 'L') {
        this.callbacks.onCycleWeather();
      } else if (isPauseKey) {
        this.callbacks.onTogglePause();
      }
    }

    if (e.code) {
      this.keys.add(e.code);
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleTouchStart(e: TouchEvent): void {
    const el = e.target as HTMLElement | null;
    if (el && el.closest('button, input, label, .ui-interactive')) return;

    e.preventDefault();
    this.callbacks.onAnyInteraction();

    if (!this.hasTriggeredFirstTouch) {
      this.hasTriggeredFirstTouch = true;
      this.callbacks.onFirstTouch?.();
    }

    const now = performance.now();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const tracker: TouchTracker = {
        id: t.identifier,
        startX: t.clientX,
        startY: t.clientY,
        anchorX: t.clientX,
        anchorY: t.clientY,
        curX: t.clientX,
        curY: t.clientY,
        prevY: t.clientY,
        startTime: now,
        prevTime: now,
        flickConsumed: false,
      };
      this.touches.set(t.identifier, tracker);

      if (this.primaryTouchId === null) {
        this.primaryTouchId = t.identifier;
      } else {
        // Second-finger tap anywhere immediately triggers Jump / Ollie without disrupting steering!
        this.jumpQueued = true;
        this.haptic(14);
      }
    }
  }

  private handleTouchMove(e: TouchEvent): void {
    if (this.touches.size === 0) return;
    e.preventDefault();

    const now = performance.now();
    const sens = clamp(this.touchSensitivity, 0.55, 1.75);
    const maxSteerPx = clamp(window.innerWidth * 0.22, 66, 128) / sens;
    const deadzoneX = 10;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const rec = this.touches.get(t.identifier);
      if (!rec) continue;

      const dtSec = Math.max(0.004, (now - rec.prevTime) / 1000);
      const vy = (t.clientY - rec.prevY) / dtSec; // px/s (negative = fast upward flick)

      rec.prevY = t.clientY;
      rec.prevTime = now;
      rec.curX = t.clientX;
      rec.curY = t.clientY;

      if (t.identifier !== this.primaryTouchId) continue;

      // 1. Horizontal Proportional Carving with soft deadzone & smart floating anchor follow
      const dx = rec.curX - rec.anchorX;
      const absDx = Math.abs(dx);
      if (absDx <= deadzoneX) {
        this.touchSteer = 0;
      } else {
        const sign = dx > 0 ? 1 : -1;
        const norm = clamp((absDx - deadzoneX) / maxSteerPx, 0, 1);
        // Subtle ergonomic response curve (fine control near center, full carve lock near outer range)
        this.touchSteer = sign * Math.pow(norm, 1.12);

        // Pull anchor gently if finger drags past 115% travel so opposite turn reversal is immediate
        const followLimit = deadzoneX + maxSteerPx * 1.15;
        if (absDx > followLimit) {
          rec.anchorX = rec.curX - sign * followLimit;
        }
      }

      // 2. Vertical Gesture Discrimination (Fast Upward Flick = Jump vs Smooth Drag Up = Tuck vs Drag Down = Brake)
      const dy = rec.curY - rec.anchorY;
      const sinceStartMs = now - rec.startTime;

      // Fast upward flick check (vy < -460 px/s AND upward displacement > 28px) -> Jump!
      if (!rec.flickConsumed && vy < -460 && dy < -28 && (sinceStartMs < 320 || this.touchTuck < 0.35)) {
        this.jumpQueued = true;
        rec.flickConsumed = true;
        this.touchTuck = 0;
        this.touchBrake = 0;
        this.tuckSuppressTimer = 0.28;
        // Re-anchor vertical center to post-flick height so finger stays neutral until explicitly moved again
        rec.anchorY = rec.curY;
        this.haptic(14);
        continue;
      }

      if (dy < -36 && this.tuckSuppressTimer <= 0) {
        // Smooth drag UP & hold -> proportional Aerodynamic Tuck
        this.touchTuck = clamp((-dy - 36) / 70, 0, 1);
        this.touchBrake = 0;
        if (dy < -135) {
          rec.anchorY = rec.curY + 135;
        }
      } else if (dy > 28) {
        // Drag DOWN -> proportional Braking up to full 70° Hockey-Stop snow wall
        this.touchBrake = clamp((dy - 28) / 86, 0, 1);
        this.touchTuck = 0;
        rec.flickConsumed = false; // Allow quick flick-jump cleanly after releasing brake
        if (dy > 142) {
          rec.anchorY = rec.curY - 142;
        }
      } else {
        // Neutral vertical deadband -> upright carving stance
        this.touchTuck = 0;
        this.touchBrake = 0;
        if (Math.abs(dy) < 18) {
          rec.flickConsumed = false;
        }
      }
    }
  }

  private handleTouchEnd(e: TouchEvent): void {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const id = e.changedTouches[i].identifier;
      this.touches.delete(id);
      if (id === this.primaryTouchId) {
        this.primaryTouchId = null;
      }
    }

    // If primary finger lifted while a second finger remains down, smoothly hand over anchor
    if (this.primaryTouchId === null && this.touches.size > 0) {
      const next = this.touches.values().next().value;
      if (next) {
        this.primaryTouchId = next.id;
        next.anchorX = next.curX;
        next.anchorY = next.curY;
        next.startTime = performance.now();
        next.flickConsumed = false;
      }
    }

    if (this.primaryTouchId === null) {
      this.touchSteer = 0;
      this.touchTuck = 0;
      this.touchBrake = 0;
    }
  }

  public dispose(target: HTMLElement): void {
    window.removeEventListener('keydown', this.boundKeyDown, true);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    target.removeEventListener('touchstart', this.boundTouchStart);
    target.removeEventListener('touchmove', this.boundTouchMove);
    target.removeEventListener('touchend', this.boundTouchEnd);
    target.removeEventListener('touchcancel', this.boundTouchEnd);
  }
}
