import { narrativeProgress } from './narrative-progress.ts';

/** 五个艺术状态共享固定画布与粒子身份，不模拟真实物理。 */
export const gravityFieldPresets = {
  chaos: { spread: 1, order: 0.08, tilt: -0.24, rings: 0, core: 3, aura: 0.24, disk: 0.08 },
  gravity: { spread: 0.78, order: 0.45, tilt: -0.24, rings: 2, core: 8, aura: 0.66, disk: 0.46 },
  order: { spread: 0.85, order: 0.96, tilt: -0.24, rings: 4, core: 11, aura: 0.92, disk: 0.88 },
  disorder: { spread: 1, order: 0.18, tilt: 0.42, rings: 1, core: 5, aura: 0.38, disk: 0.22 },
  reconstruction: { spread: 0.72, order: 0.75, tilt: 0.12, rings: 3, core: 9, aura: 0.78, disk: 0.72 },
} as const;

export type GravityFieldStage = keyof typeof gravityFieldPresets;

export function gravityField(stage: GravityFieldStage) {
  const preset = gravityFieldPresets[stage];
  const particles = Array.from({ length: 72 }, (_, index) => {
    const angle = index * 2.399963229728653;
    const radius = (26 + 164 * Math.sqrt((index + 0.5) / 72)) * preset.spread;
    const ring = (40 + (index % 4) * 43) * preset.spread;
    const distance = radius + (ring - radius) * preset.order;
    const flatten = 0.55 - 0.25 * preset.order;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance * flatten;
    return {
      x: 240 + x * Math.cos(preset.tilt) - y * Math.sin(preset.tilt),
      y: 120 + x * Math.sin(preset.tilt) + y * Math.cos(preset.tilt),
      r: 0.65 + (index % 5) * 0.27,
      opacity: 0.35 + (index % 7) * 0.09,
    };
  });
  const orbits = Array.from({ length: preset.rings }, (_, index) => ({
    rx: (40 + index * 43) * preset.spread,
    ry: (40 + index * 43) * preset.spread * (0.55 - 0.25 * preset.order),
  }));
  const diskRx = 182 * preset.spread;
  const diskRy = diskRx * (0.55 - 0.25 * preset.order);
  return { particles, orbits, core: preset.core, haloRadius: preset.core * 5, aura: preset.aura, diskRx, diskRy, diskOpacity: preset.disk, tiltDegrees: preset.tilt * 180 / Math.PI };
}

export const gravityFieldStages = Object.keys(gravityFieldPresets) as GravityFieldStage[];
const keyframes = gravityFieldStages.map(gravityField);
const orbitCount = Math.max(...keyframes.map(frame => frame.orbits.length));

/** 进度映射不依赖时间或浏览器；固定粒子与轨道槽位允许直接更新 SVG。 */
export function gravityFieldAt(progress: number) {
  const { index, stageIndex, mix } = narrativeProgress(progress, keyframes.length);
  const a = keyframes[index];
  const b = keyframes[index + 1];
  return {
    stage: gravityFieldStages[stageIndex],
    particles: a.particles.map((p, i) => ({
      x: mix(p.x, b.particles[i].x), y: mix(p.y, b.particles[i].y),
      r: p.r, opacity: p.opacity,
    })),
    orbits: Array.from({ length: orbitCount }, (_, i) => {
      const left = a.orbits[i];
      const right = b.orbits[i];
      return {
        rx: mix(left?.rx ?? right?.rx ?? 0, right?.rx ?? left?.rx ?? 0),
        ry: mix(left?.ry ?? right?.ry ?? 0, right?.ry ?? left?.ry ?? 0),
        opacity: mix(left ? 1 : 0, right ? 1 : 0),
      };
    }),
    core: mix(a.core, b.core),
    haloRadius: mix(a.haloRadius, b.haloRadius),
    aura: mix(a.aura, b.aura),
    diskRx: mix(a.diskRx, b.diskRx),
    diskRy: mix(a.diskRy, b.diskRy),
    diskOpacity: mix(a.diskOpacity, b.diskOpacity),
    tiltDegrees: mix(a.tiltDegrees, b.tiltDegrees),
  };
}

/** 两层固定远景星野只在构建时生成，不进入逐帧更新。 */
export function gravityBackdrop() {
  return [0, 1].map(layer => Array.from({ length: layer === 0 ? 96 : 28 }, (_, index) => {
    const seed = index + 1 + layer * 137;
    const x = 4 + ((seed * 137 + 53) % 472);
    const y = 4 + ((seed * seed * 71 + seed * 37) % 232);
    return { x, y };
  }));
}

/** 固定单位盘上的星尘纹理，仅在构建时生成；帧循环只更新整个盘。 */
export function gravityDiskDust() {
  return Array.from({ length: 96 }, (_, i) => {
    const angle = i * 2.399963229728653;
    const radius = 0.34 + 0.60 * Math.sqrt((i + 0.5) / 96);
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
}

export function gravityDiskTransform(frame: { diskRx: number; diskRy: number; tiltDegrees: number }) {
  return `translate(240 120) rotate(${frame.tiltDegrees.toFixed(3)}) scale(${frame.diskRx.toFixed(3)} ${frame.diskRy.toFixed(3)})`;
}
