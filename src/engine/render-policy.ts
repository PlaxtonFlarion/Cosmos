/** Pure rendering rules shared by scenes; no DOM, Three.js or timers. */
export type RenderState = Readonly<{
  disposed: boolean;
  contextLost: boolean;
  inViewport: boolean;
  documentHidden: boolean;
  suspended: boolean;
  reducedMotion: boolean;
}>;

export const MAX_PIXEL_RATIO = 1.5;
export const MAX_BUFFER_PIXELS = 2_000_000;
export const MAX_FRAME_DELTA_SECONDS = 0.05;

export function canDraw(state: RenderState): boolean {
  return !state.disposed && !state.contextLost && state.inViewport &&
    !state.documentHidden && !state.suspended;
}

export function canAnimate(state: RenderState): boolean {
  return canDraw(state) && !state.reducedMotion;
}

/** Bound physical drawing-buffer area without changing CSS canvas size. */
export function pixelRatio(width: number, height: number, deviceRatio: number): number {
  const w = Number.isFinite(width) ? Math.max(1, width) : 1;
  const h = Number.isFinite(height) ? Math.max(1, height) : 1;
  const dpr = Number.isFinite(deviceRatio) && deviceRatio > 0 ? deviceRatio : 1;
  return Math.min(dpr, MAX_PIXEL_RATIO, Math.sqrt(MAX_BUFFER_PIXELS / (w * h)));
}

/** Do not advance the scene clock during suspension or an unusually long frame. */
export function frameDelta(previous: number | null, now: number): number {
  if (previous === null || !Number.isFinite(previous) || !Number.isFinite(now)) return 0;
  return Math.min(MAX_FRAME_DELTA_SECONDS, Math.max(0, (now - previous) / 1000));
}
