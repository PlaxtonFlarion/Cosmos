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
