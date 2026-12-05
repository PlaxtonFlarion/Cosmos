import { setSceneAttribute as set } from '../narrative-timeline';
import { gravityFieldAt, gravityDiskTransform } from '../gravity-field';

/** 同一场景绘制适配器服务详情时间轴与首页滚动旅程。 */
export function bindGravityScene(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>('[data-timeline-field]');
  const orbitGroup = svg?.querySelector<SVGGElement>('[data-orbits]');
  const orbits = svg?.querySelectorAll<SVGEllipseElement>('[data-orbits] ellipse');
  const particles = svg?.querySelectorAll<SVGCircleElement>('[data-particles] circle');
  const halo = svg?.querySelector<SVGCircleElement>('[data-halo]');
  const disk = svg?.querySelector<SVGGElement>('[data-disk]');
  const core = svg?.querySelector<SVGCircleElement>('[data-core]');
  if (orbitGroup && orbits?.length === 4 && particles?.length === 72 && halo && core && disk) {
    return (progress: number) => {
      const frame = gravityFieldAt(progress);
      set(orbitGroup, 'transform', `rotate(${frame.tiltDegrees.toFixed(3)} 240 120)`);
      frame.orbits.forEach((orbit, i) => {
        set(orbits[i], 'rx', orbit.rx);
        set(orbits[i], 'ry', orbit.ry);
        set(orbits[i], 'opacity', orbit.opacity);
      });
      frame.particles.forEach((particle, i) => {
        set(particles[i], 'cx', particle.x);
        set(particles[i], 'cy', particle.y);
      });
      set(disk, 'transform', gravityDiskTransform(frame));
      set(disk, 'opacity', frame.diskOpacity);
      set(halo, 'r', frame.haloRadius);
      set(halo, 'opacity', frame.aura);
      set(core, 'r', frame.core);
      return frame.stage;
    };
  }
}
