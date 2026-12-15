/**
 * Frame-rate-independent 3D motion & performance utilities.
 * Ensures identical physical timing across 60Hz, 100Hz, 120Hz, and 144Hz displays.
 */

export const MAX_FRAME_DELTA = 0.05; // 50ms clamp prevents jumps after tab switches

/**
 * Clamp frame delta time (seconds) to safe bounds for simulation & damping.
 */
export function clampDelta(deltaSeconds: number): number {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return 1 / 60;
  return Math.min(deltaSeconds, MAX_FRAME_DELTA);
}

/**
 * Frame-rate-independent exponential damping (equivalent to THREE.MathUtils.damp).
 * lambda ~ 4..14 controls responsiveness; dt is clamped delta in seconds.
 */
export function damp(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * Cap devicePixelRatio cleanly for WebGL renderers without sacrificing sharpness.
 */
export function getCappedDpr(isCompact = false): number {
  if (typeof window === "undefined") return 1;
  const raw = window.devicePixelRatio || 1;
  return Math.min(raw, isCompact ? 1.5 : 2);
}

/**
 * Detect user reduced-motion preference safely.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Detect compact/mobile viewport safely.
 */
export function isCompactViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.innerWidth < 768;
}
