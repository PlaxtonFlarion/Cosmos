import { universes, type Universe } from './universes.ts';

/** 百分比坐标仅表达阅读旅程，不表示产品依赖或真实天体位置。 */
export const atlasPositions = {
  appserver: { x: 18, y: 29 },
  memrix: { x: 50, y: 18 },
  framix: { x: 82, y: 29 },
  fabric: { x: 82, y: 70 },
  mind: { x: 50, y: 79 },
  aether: { x: 18, y: 70 },
} as const satisfies Record<Universe['slug'], { x: number; y: number }>;

export const atlasSectors = universes.map(universe => ({
  universe,
  ...atlasPositions[universe.slug],
  anchor: 'sector-' + universe.slug,
  macro: '/macrocosm/' + universe.slug + '/',
  micro: '/microcosm/' + universe.slug + '/',
}));

/** 按注册表顺序连接星域；不引入第二套章节顺序。 */
export const atlasJourney = atlasSectors.slice(1).map((to, index) => ({
  from: atlasSectors[index], to,
}));
