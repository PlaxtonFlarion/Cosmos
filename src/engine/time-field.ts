import { narrativeProgress } from './narrative-progress.ts';

/** 时间切片是艺术隐喻，固定几何不代表真实物理时间。 */
export const timePresets = {
  slicing: { cursor: 0, trace: 0.12, slices: [1, .35, .24, .18, .14, .12] },
  capture: { cursor: 2, trace: 0.28, slices: [.42, .55, 1, .24, .18, .12] },
  reconstruction: { cursor: 5, trace: 0.95, slices: [.72, .78, .84, .90, .96, 1] },
  rewind: { cursor: 1, trace: 0.65, slices: [.86, 1, .48, .36, .24, .16] },
} as const;

export type TimeStage = keyof typeof timePresets;
export const timeFieldStages = Object.keys(timePresets) as TimeStage[];
export const timeSlices = [142, 103, 76, 96, 144, 113].map((y, i) => ({ x: 55 + i * 74, y }));

export function timeField(stage: TimeStage) {
  const preset = timePresets[stage];
  return {
    stage,
    slices: timeSlices.map((point, i) => ({ ...point, opacity: preset.slices[i] })),
    cursor: { ...timeSlices[preset.cursor] },
    trace: preset.trace,
  };
}

const frames = timeFieldStages.map(timeField);

/** 按关键帧插值，回溯阶段让光点沿时间切片反向移动。 */
export function timeFieldAt(progress: number) {
  const { index, stageIndex, mix } = narrativeProgress(progress, frames.length);
  const a = frames[index];
  const b = frames[index + 1];
  // 光点按折线的切片顺序插值，跨越多个切片时不抄近路。
  const cursorIndex = mix(timePresets[a.stage].cursor, timePresets[b.stage].cursor);
  const left = Math.min(Math.floor(cursorIndex), timeSlices.length - 2);
  const local = cursorIndex - left;
  const start = timeSlices[left];
  const end = timeSlices[left + 1];
  return {
    stage: timeFieldStages[stageIndex],
    slices: a.slices.map((point, i) => ({ ...point, opacity: mix(point.opacity, b.slices[i].opacity) })),
    cursor: { x: start.x + (end.x - start.x) * local, y: start.y + (end.y - start.y) * local },
    trace: mix(a.trace, b.trace),
  };
}

/** 残影只覆盖已经经过的折线，回溯时沿同一路径收缩。 */
export function timeTrail(frame: { cursor: { x: number; y: number }; trace: number }) {
  const passed = timeSlices.filter(point => point.x < frame.cursor.x);
  const points = [...passed, frame.cursor];
  return {
    path: points.map((point, i) => `${i === 0 ? 'M' : 'L'}${point.x.toFixed(3)} ${point.y.toFixed(3)}`).join(' '),
    opacity: frame.trace * .85,
  };
}
