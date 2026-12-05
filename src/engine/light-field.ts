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
  const value = Number.isNaN(progress) ? 0 : Math.max(0, Math.min(1, progress));
  const position = value * (frames.length - 1);
  const index = Math.min(Math.floor(position), frames.length - 2);
  const fraction = position - index;
  const blend = fraction * fraction * (3 - 2 * fraction);
  const a = frames[index];
  const b = frames[index + 1];
  const mix = (from: number, to: number) => from + (to - from) * blend;
  return {
    stage: lightFieldStages[Math.round(position)],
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
