/** 等距关键帧定位与平滑插值，场景自行决定几何和可见性。 */
export function narrativeProgress(progress: number, count: number) {
  if (!Number.isInteger(count) || count < 2) throw new RangeError('至少需要两个关键帧');
  const value = Number.isNaN(progress) ? 0 : Math.max(0, Math.min(1, progress));
  const position = value * (count - 1);
  const index = Math.min(Math.floor(position), count - 2);
  const fraction = position - index;
  const blend = fraction * fraction * (3 - 2 * fraction);
  return { index, stageIndex: Math.round(position), mix: (from: number, to: number) => from + (to - from) * blend };
}
