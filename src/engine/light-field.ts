import {interpolateLight} from './narrative-keyframes.ts';
export {lightOptics} from './narrative-keyframes.ts';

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
export const lightKeyframes={stages:lightFieldStages,frames:lightFieldStages.map(lightField)};


/** 固定波前槽位与渐隐插值保证拖动和反向播放一致。 */
export function lightFieldAt(progress:number){return interpolateLight(lightKeyframes,progress);}

/** 光束包络与接收端光晕共享静态、连续画面的纯几何映射。 */

