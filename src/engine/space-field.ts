import {interpolateSpace,columns,rows} from './narrative-keyframes.ts';
export {spaceSurface,spaceEdges} from './narrative-keyframes.ts';

/** 空间织物的艺术几何；节点身份与边连接固定，不表示真实计算拓扑。 */
export const spacePresets = {
  folding: { fold: 0.9, gather: 0, weave: 0.18 },
  convergence: { fold: 0.65, gather: 0.48, weave: 0.38 },
  weaving: { fold: 0.38, gather: 0.2, weave: 0.95 },
  formation: { fold: 0.08, gather: 0, weave: 0.78 },
} as const;
export type SpaceStage = keyof typeof spacePresets;
export const spaceStages = Object.keys(spacePresets) as SpaceStage[];


export function spaceField(stage: SpaceStage) {
  const { fold, gather, weave } = spacePresets[stage];
  return {
    stage,
    nodes: Array.from({ length: columns * rows }, (_, i) => {
      const col = i % columns;
      const row = Math.floor(i / columns);
      const x = (col - 2) * 74;
      const y = (row - 1.5) * 42;
      return {
        x: 240 + x * (1 - gather) + fold * y * 0.45,
        y: 120 + y * (1 - gather) + fold * Math.sin(col * 1.4 + row * 0.65) * 26,
      };
    }),
    weave,
  };
}
export const spaceKeyframes={stages:spaceStages,frames:spaceStages.map(spaceField)};

export function spaceFieldAt(progress:number){return interpolateSpace(spaceKeyframes,progress);}

/** 12 个网格面合并为两组交错的路径，随现有节点变形。 */

