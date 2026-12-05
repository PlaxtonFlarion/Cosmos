import { setSceneAttribute as set } from '../narrative-timeline';
import { connectionFieldAt, connectionLinks, connectionStars, connectionLights } from '../connection-field';

/** 同一场景绘制适配器服务详情时间轴与首页滚动旅程。 */
export function bindConnectionScene(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>('[data-connection-timeline-field]');
  const links = svg?.querySelectorAll<SVGGElement>('[data-connection-link]');
  const paths = svg?.querySelectorAll<SVGPathElement>('[data-connection-path]');
  const fronts = svg?.querySelectorAll<SVGCircleElement>('[data-connection-front]');
  const halos = svg?.querySelectorAll<SVGGElement>('[data-connection-halo]');
  if (links?.length === connectionLinks.length && paths?.length === connectionLinks.length * 2 && fronts?.length === connectionLinks.length && halos?.length === connectionStars.length) {
    return (progress: number) => {
      const frame = connectionFieldAt(progress);
      connectionLights(frame).forEach((opacity, i) => set(halos[i], 'opacity', opacity));
      frame.links.forEach((link, i) => {
        set(links[i], 'opacity', link.opacity);
        set(paths[i * 2], 'd', link.path);
        set(paths[i * 2 + 1], 'd', link.path);
        set(fronts[i], 'cx', link.x);
        set(fronts[i], 'cy', link.y);
      });
      return frame.stage;
    };
  }
}
