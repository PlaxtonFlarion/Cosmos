import { setSceneAttribute as set } from '../narrative-timeline';
import { mindFieldAt, mindOptics } from '../mind-field';

/** 同一场景绘制适配器服务详情时间轴与首页滚动旅程。 */
export function bindMindScene(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>('[data-mind-timeline-field]');
  const signals = svg?.querySelector<SVGGElement>('[data-mind-channel="signals"]');
  const branches = svg?.querySelector<SVGGElement>('[data-mind-channel="branches"]');
  const selected = svg?.querySelector<SVGGElement>('[data-mind-channel="selected"]');
  const action = svg?.querySelector<SVGGElement>('[data-mind-channel="action"]');
  const halo = svg?.querySelector<SVGCircleElement>('[data-mind-halo]');
  const gate = svg?.querySelector<SVGCircleElement>('[data-mind-gate]');
  const receiver = svg?.querySelector<SVGCircleElement>('[data-mind-receiver]');
  if (signals && branches && selected && action && halo && gate && receiver) {
    return (progress: number) => {
      const frame = mindFieldAt(progress);
      const optics = mindOptics(frame);
      set(halo, 'r', optics.coreRadius);
      set(gate, 'opacity', optics.gateOpacity);
      set(receiver, 'r', optics.receiverRadius);
      set(signals, 'opacity', frame.signals);
      set(branches, 'opacity', frame.branches);
      set(selected, 'opacity', frame.selected);
      set(action, 'opacity', frame.action);
      return frame.stage;
    };
  }
}
