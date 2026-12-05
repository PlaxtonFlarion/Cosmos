/** 五个艺术状态共享固定画布与粒子身份，不模拟真实物理。 */
export const gravityFieldPresets = {
  chaos: { spread: 1, order: 0.08, tilt: -0.24, rings: 0, core: 3 },
  gravity: { spread: 0.78, order: 0.45, tilt: -0.24, rings: 2, core: 8 },
  order: { spread: 0.85, order: 0.96, tilt: -0.24, rings: 4, core: 11 },
  disorder: { spread: 1, order: 0.18, tilt: 0.42, rings: 1, core: 5 },
  reconstruction: { spread: 0.72, order: 0.75, tilt: 0.12, rings: 3, core: 9 },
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
  return { particles, orbits, core: preset.core, tiltDegrees: preset.tilt * 180 / Math.PI };
}
