import { setSceneAttribute as set } from '../narrative-timeline';
import { lightFieldAt, lightOptics } from '../light-field';

/** 同一场景绘制适配器服务详情时间轴与首页滚动旅程。 */
export function bindLightScene(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>('[data-light-timeline-field]');
  const beam = svg?.querySelector<SVGPathElement>('[data-beam]');
  const waves = svg?.querySelectorAll<SVGEllipseElement>('[data-wavefront]');
  const detector = svg?.querySelector<SVGGElement>('[data-detector]');
  const envelope = svg?.querySelector<SVGPathElement>('[data-envelope]');
  const receiverGlow = svg?.querySelector<SVGCircleElement>('[data-receiver-glow]');
  if (beam && waves?.length === 5 && detector && envelope && receiverGlow) {
    return (progress: number) => {
      const frame = lightFieldAt(progress);
      const optics = lightOptics(frame);
      set(envelope, 'd', optics.envelopePath);
      set(envelope, 'opacity', optics.envelopeOpacity);
      set(receiverGlow, 'r', optics.receiverRadius);
      set(beam, 'd', `M48 120 L${frame.beamEnd.toFixed(3)} 120`);
      set(beam, 'opacity', frame.energy);
      frame.wavefronts.forEach((wave, i) => {
        set(waves[i], 'cx', wave.x);
        set(waves[i], 'ry', wave.radius);
        set(waves[i], 'opacity', wave.opacity);
      });
      set(detector, 'opacity', frame.detectorOpacity);
      return frame.stage;
    };
  }
}
