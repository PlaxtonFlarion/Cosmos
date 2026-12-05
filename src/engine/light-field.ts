import { narrativeProgress } from './narrative-progress.ts';

/** 光的传播与留痕是艺术隐喻，不表示实际测量值。 */
export const lightPresets = {
  emission: { reach: 0.22, energy: 0.95, traces: 1 },
  propagation: { reach: 0.65, energy: 0.72, traces: 3 },
  attenuation: { reach: 1, energy: 0.34, traces: 5 },
  observation: { reach: 1, energy: 0.58, traces: 5 },
} as const;

export type LightStage = keyof typeof lightPresets;

export function lightField(stage: LightStage) {
  const { reach, energy, traces } = lightPresets[stage];
  return {
    energy,
    wavefronts: Array.from({ length: traces }, (_, i) => {
      const distance = (i + 1) / traces;
      return {
        x: 48 + 374 * reach * distance,
        radius: 12 + 72 * distance * reach,
        opacity: energy * (1 - distance * 0.55),
      };
    }),
    beamEnd: 48 + 374 * reach,
    detectorOpacity: stage === 'observation' ? 1 : 0.12,
  };
}

export const lightFieldStages = Object.keys(lightPresets) as LightStage[];
const frames = lightFieldStages.map(lightField);
const slots = Math.max(...frames.map(frame => frame.wavefronts.length));

/** 固定波前槽位与渐隐插值保证拖动和反向播放一致。 */
export function lightFieldAt(progress: number) {
  const { index, stageIndex, mix } = narrativeProgress(progress, frames.length);
  const a = frames[index];
  const b = frames[index + 1];
  return {
    stage: lightFieldStages[stageIndex],
    energy: mix(a.energy, b.energy),
    beamEnd: mix(a.beamEnd, b.beamEnd),
    detectorOpacity: mix(a.detectorOpacity, b.detectorOpacity),
    wavefronts: Array.from({ length: slots }, (_, i) => {
      const left = a.wavefronts[i];
      const right = b.wavefronts[i];
      return {
        x: mix(left?.x ?? right?.x ?? 48, right?.x ?? left?.x ?? 48),
        radius: mix(left?.radius ?? right?.radius ?? 12, right?.radius ?? left?.radius ?? 12),
        opacity: mix(left?.opacity ?? 0, right?.opacity ?? 0),
      };
    }),
  };
}

/** 光束包络与接收端光晕共享静态、连续画面的纯几何映射。 */
export function lightOptics(frame: { beamEnd: number; energy: number; detectorOpacity: number }) {
  const reach = (frame.beamEnd - 48) / 374;
  const width = 8 + 34 * reach;
  const middle = 48 + (frame.beamEnd - 48) * 0.52;
  const n = (value: number) => value.toFixed(3);
  return {
    width,
    envelopePath: `M48 120 Q${n(middle)} ${n(120 - width * .35)} ${n(frame.beamEnd)} ${n(120 - width)} L${n(frame.beamEnd)} ${n(120 + width)} Q${n(middle)} ${n(120 + width * .35)} 48 120 Z`,
    envelopeOpacity: frame.energy * .65,
    receiverRadius: 18 + 22 * frame.detectorOpacity,
  };
}
