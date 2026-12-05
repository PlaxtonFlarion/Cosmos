import { narrativeProgress } from './narrative-progress.ts';

/** 星辰之间的信号与分支仅为艺术隐喻，不代表实际代理的决策。 */
export const mindPresets = {
  perception: { signals: 1, branches: 0.12, selected: 0.1, action: 0.08 },
  inference: { signals: 0.65, branches: 0.92, selected: 0.35, action: 0.08 },
  decision: { signals: 0.35, branches: 0.22, selected: 1, action: 0.12 },
  action: { signals: 0.25, branches: 0.12, selected: 0.88, action: 1 },
} as const;
export type MindStage = keyof typeof mindPresets;
export const mindFieldStages = Object.keys(mindPresets) as MindStage[];
export function mindField(stage: MindStage) {
  return { stage, ...mindPresets[stage] };
}
const frames = mindFieldStages.map(mindField);
export function mindFieldAt(progress: number) {
  const { index, stageIndex, mix } = narrativeProgress(progress, frames.length);
  const a = frames[index];
  const b = frames[index + 1];
  return {
    stage: mindFieldStages[stageIndex],
    signals: mix(a.signals, b.signals),
    branches: mix(a.branches, b.branches),
    selected: mix(a.selected, b.selected),
    action: mix(a.action, b.action),
  };
}

/** 星核响应分支强度，边界与外部光晕仅表达艺术叙事。 */
export function mindOptics(frame: { signals: number; branches: number; selected: number; action: number }) {
  return {
    coreRadius: 32 + 20 * frame.signals + 14 * frame.branches,
    gateOpacity: frame.selected * .65,
    receiverRadius: 12 + 24 * frame.action,
  };
}
