/** 场景共享的纯渲染规则，不依赖 DOM、Three.js 或定时器。 */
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

/** 限制物理绘制缓冲区面积，不改变 Canvas 的 CSS 尺寸。 */
export function pixelRatio(width: number, height: number, deviceRatio: number): number {
  const w = Number.isFinite(width) ? Math.max(1, width) : 1;
  const h = Number.isFinite(height) ? Math.max(1, height) : 1;
  const dpr = Number.isFinite(deviceRatio) && deviceRatio > 0 ? deviceRatio : 1;
  return Math.min(dpr, MAX_PIXEL_RATIO, Math.sqrt(MAX_BUFFER_PIXELS / (w * h)));
}

/** 挂起后首帧不推进场景时钟，异常长帧的时间增量受限。 */
export function frameDelta(previous: number | null, now: number): number {
  if (previous === null || !Number.isFinite(previous) || !Number.isFinite(now)) return 0;
  return Math.min(MAX_FRAME_DELTA_SECONDS, Math.max(0, (now - previous) / 1000));
}
