/** 实体标识的程序化网格；不依赖 WebGL，可直接验证几何。 */
export type BandOptions = {
  radius: number; width: number; depth: number;
  arc?: number; start?: number; wave?: number; twist?: number; squareness?: number;
};
export type MeshData = { positions: number[]; indices: number[] };
const tau = Math.PI * 2;

/** 圆角矩形截面的空间织带，可闭合也可截断；截断端面封闭。 */
export function sculptBand(options: BandOptions): MeshData {
  const {radius, width, depth, arc = tau, start = 0, wave = 0, twist = 0, squareness = 1} = options;
  const segments = Math.max(12, Math.ceil(96 * arc / tau));
  const sides = 8;
  const closed = Math.abs(arc - tau) < 1e-6 && Number.isInteger(twist);
  const rings = closed ? segments : segments + 1;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < rings; i++) {
    const t = start + arc * i / segments;
    const c = Math.cos(t), s = Math.sin(t);
    const x = radius * Math.sign(c) * Math.abs(c) ** squareness;
    const y = radius * Math.sign(s) * Math.abs(s) ** squareness;
    const z = wave * Math.sin(t * 2);
    const roll = twist * t;
    for (let j = 0; j < sides; j++) {
      const a = tau * j / sides;
      const u = Math.cos(a) * width / 2;
      const v = Math.sin(a) * depth / 2;
      const radial = u * Math.cos(roll) - v * Math.sin(roll);
      const vertical = u * Math.sin(roll) + v * Math.cos(roll);
      positions.push(x + c * radial, y + s * radial, z + vertical);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides;
      const next = ((i + 1) % rings) * sides;
      const c = next + j, d = next + (j + 1) % sides;
      indices.push(a, c, b, b, c, d);
    }
  }
  if (!closed) {
    // 端盖单独复制边缘，避免光滑侧面的法线跨越硬切面。
    const first = positions.length / 3;
    positions.push(...positions.slice(0, sides * 3));
    const last = positions.length / 3;
    positions.push(...positions.slice(segments * sides * 3, (segments + 1) * sides * 3));
    for (let j = 1; j < sides - 1; j++) {
      indices.push(first, first + j, first + j + 1);
      indices.push(last, last + j + 1, last + j);
    }
  }
  return { positions, indices };
}

/** 独立三角面保留真实切割棱线，不将法线平滑成球。 */
export function sculptCrystal(radius: number, top: number, bottom: number, sides = 5): MeshData {
  const positions: number[] = [];
  const indices: number[] = [];
  const vertex = (i: number) => {
    const angle = tau * i / sides + Math.PI / 2;
    return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
  };
  const triangle = (a: number[], b: number[], c: number[]) => {
    const i = positions.length / 3;
    positions.push(...a, ...b, ...c);
    indices.push(i, i+1, i+2);
  };
  for (let i = 0; i < sides; i++) {
    const a = vertex(i), b = vertex(i+1);
    triangle([0, top, 0], b, a);
    triangle([0, -bottom, 0], a, b);
  }
  return {positions, indices};
}
