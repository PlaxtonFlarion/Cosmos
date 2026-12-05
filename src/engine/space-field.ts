import { narrativeProgress } from './narrative-progress.ts';

/** 空间织物的艺术几何；节点身份与边连接固定，不表示真实计算拓扑。 */
export const spacePresets = {
  folding: { fold: 0.9, gather: 0, weave: 0.18 },
  convergence: { fold: 0.65, gather: 0.48, weave: 0.38 },
  weaving: { fold: 0.38, gather: 0.2, weave: 0.95 },
  formation: { fold: 0.08, gather: 0, weave: 0.78 },
} as const;
export type SpaceStage = keyof typeof spacePresets;
export const spaceStages = Object.keys(spacePresets) as SpaceStage[];
const columns = 5;
const rows = 4;
export const spaceEdges = Array.from({ length: columns * rows }, (_, i) => [
  ...(i % columns < columns - 1 ? [{ from: i, to: i + 1 }] : []),
  ...(Math.floor(i / columns) < rows - 1 ? [{ from: i, to: i + columns }] : []),
]).flat();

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
const frames = spaceStages.map(spaceField);

export function spaceFieldAt(progress: number) {
  const { index, stageIndex, mix } = narrativeProgress(progress, frames.length);
  const a = frames[index];
  const b = frames[index + 1];
  return {
    stage: spaceStages[stageIndex],
    nodes: a.nodes.map((node, i) => ({ x: mix(node.x, b.nodes[i].x), y: mix(node.y, b.nodes[i].y) })),
    weave: mix(a.weave, b.weave),
  };
}

/** 12 个网格面合并为两组交错的路径，随现有节点变形。 */
export function spaceSurface(frame: { nodes: { x: number; y: number }[]; weave: number }) {
  const paths = ['', ''];
  for (let row = 0; row < rows - 1; row++) {
    for (let col = 0; col < columns - 1; col++) {
      const i = row * columns + col;
      const points = [i, i + 1, i + columns + 1, i + columns].map(index => frame.nodes[index]);
      paths[(row + col) % 2] += points.map((p, j) => `${j === 0 ? 'M' : 'L'}${p.x.toFixed(3)} ${p.y.toFixed(3)}`).join(' ') + ' Z ';
    }
  }
  return { paths: paths.map(path => path.trim()), opacity: frame.weave * .72 };
}
