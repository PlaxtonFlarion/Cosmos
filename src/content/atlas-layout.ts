import { universes, type Universe } from './universes.ts';
import { chapterLinks } from './chapter-links.ts';

/** 百分比坐标仅表达阅读旅程，不表示产品依赖或真实天体位置。 */
export const atlasPositions = {
  memrix: { x: 18, y: 29 },
  framix: { x: 50, y: 18 },
  mind: { x: 82, y: 29 },
  aether: { x: 82, y: 70 },
  fabric: { x: 50, y: 79 },
  appserver: { x: 18, y: 70 },
} as const satisfies Record<Universe['slug'], { x: number; y: number }>;

export const atlasSectors = universes.map(universe => ({
  universe,
  ...atlasPositions[universe.slug],
  ...chapterLinks(universe.slug),
}));

/** 按注册表顺序连接星域；不引入第二套章节顺序。 */
export const atlasJourney = atlasSectors.slice(1).map((to, index) => ({
  from: atlasSectors[index], to,
}));
