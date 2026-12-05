import { setSceneAttribute as set } from '../narrative-timeline';
import { timeFieldAt, timeTrail } from '../time-field';

/** 同一场景绘制适配器服务详情时间轴与首页滚动旅程。 */
export function bindTimeScene(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>('[data-time-timeline-field]');
  const slices = svg?.querySelectorAll<SVGGElement>('[data-time-slice]');
  const trace = svg?.querySelector<SVGPolylineElement>('[data-time-trace]');
  const cursor = svg?.querySelector<SVGGElement>('[data-time-cursor]');
  const trail = svg?.querySelector<SVGPathElement>('[data-time-trail]');
  if (slices?.length === 6 && trace && cursor && trail) {
    return (progress: number) => {
      const frame = timeFieldAt(progress);
      const optics = timeTrail(frame);
      set(trail, 'd', optics.path);
      set(trail, 'opacity', optics.opacity);
      frame.slices.forEach((slice, i) => set(slices[i], 'opacity', slice.opacity));
      set(trace, 'opacity', frame.trace);
      set(cursor, 'transform', `translate(${frame.cursor.x.toFixed(3)} ${frame.cursor.y.toFixed(3)})`);
      return frame.stage;
    };
  }
}
