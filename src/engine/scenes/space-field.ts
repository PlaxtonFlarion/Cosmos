import { setSceneAttribute as set } from '../narrative-timeline';
import { spaceEdges, spaceFieldAt, spaceSurface } from '../space-field';

/** 同一场景绘制适配器服务详情时间轴与首页滚动旅程。 */
export function bindSpaceScene(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>('[data-space-timeline-field]');
  const nodes = svg?.querySelectorAll<SVGCircleElement>('[data-space-node]');
  const edges = svg?.querySelectorAll<SVGLineElement>('[data-space-edge]');
  const weave = svg?.querySelector<SVGGElement>('[data-space-weave]');
  const surface = svg?.querySelector<SVGGElement>('[data-space-surface]');
  const faces = svg?.querySelectorAll<SVGPathElement>('[data-space-face]');
  if (nodes?.length === 20 && edges?.length === spaceEdges.length && weave && surface && faces?.length === 2) {
    return (progress: number) => {
      const frame = spaceFieldAt(progress);
      const optics = spaceSurface(frame);
      set(surface, 'opacity', optics.opacity);
      optics.paths.forEach((path, i) => set(faces[i], 'd', path));
      frame.nodes.forEach((node, i) => { set(nodes[i], 'cx', node.x); set(nodes[i], 'cy', node.y); });
      spaceEdges.forEach((edge, i) => {
        const a = frame.nodes[edge.from];
        const b = frame.nodes[edge.to];
        set(edges[i], 'x1', a.x); set(edges[i], 'y1', a.y);
        set(edges[i], 'x2', b.x); set(edges[i], 'y2', b.y);
      });
      set(weave, 'opacity', frame.weave);
      return frame.stage;
    };
  }
}
