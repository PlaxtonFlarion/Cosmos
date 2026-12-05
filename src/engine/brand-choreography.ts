/** 六章独立镜头与粒子成形路径。所有参数都是艺术构图，不是物理仿真。 */
export const brandKinds = ['orbit','light','time','space','mind','connection'] as const;
export type BrandKind = typeof brandKinds[number];
type Vec3 = readonly [number, number, number];
type Shot = readonly [distance: number, yaw: number, pitch: number, roll: number, gather: number, solid: number, dust: number];
// 从现象、聚合、成形到稳定标识，各章保留不同节奏和镜头方位。
const shots = {
  orbit: [[7.8,-.65,.37,.13,0,0,1],[7.0,-.39,.25,.04,.28,.08,1],[6.1,.24,.13,-.08,.9,.86,.62],[5.65,.08,.08,0,1,1,0]],
  light: [[8.2,-.4,.12,-.22,0,0,1],[7.3,.53,.18,-.08,.43,.14,1],[6.3,.35,-.13,.09,.92,.88,.56],[5.95,-.12,.06,-.05,1,1,0]],
  time: [[8.0,.82,.05,-.16,0,0,1],[7.1,.55,.16,-.05,.31,.17,1],[6.4,-.45,.07,.07,.89,.82,.55],[5.85,-.18,.12,0,1,1,0]],
  space: [[7.9,-.5,.65,.06,0,0,1],[7.5,-.22,.45,.17,.23,.08,1],[6.4,.53,-.14,-.14,.86,.79,.67],[5.65,.13,.10,0,1,1,0]],
  mind: [[7.8,.20,-.26,.28,0,0,1],[7.2,-.42,.17,-.12,.34,.1,1],[6.15,.16,.17,.06,.94,.86,.52],[5.85,-.08,.06,0,1,1,0]],
  connection: [[8.5,-.14,.31,-.08,0,0,1],[7.5,.22,.14,-.1,.22,.12,1],[6.5,-.28,.17,.08,.83,.79,.69],[6.1,.08,.08,0,1,1,0]],
} as const satisfies Record<BrandKind, readonly Shot[]>;
const clamp = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
const ease = (value: number) => { const t = clamp(value); return t*t*(3-2*t); };
export const brandShotStops = [0,.27,.66,1] as const;
export function brandShot(kind: BrandKind, progress: number) {
  const p = clamp(progress);
  const index = p < .27 ? 0 : p < .66 ? 1 : 2;
  const t = ease((p-brandShotStops[index])/(brandShotStops[index+1]-brandShotStops[index]));
  const a = shots[kind][index], b = shots[kind][index+1];
  const mix = (i: number) => a[i]+(b[i]-a[i])*t;
  return {distance:mix(0), yaw:mix(1), pitch:mix(2), roll:mix(3), gather:mix(4), solid:mix(5), dust:mix(6)};
}

/** 确定性的六种起源：轨道尘埃、光束、时间片、织网、分支、双星。 */
export function brandOrigin(kind: BrandKind, index: number, count: number): Vec3 {
  const t = (index+.5)/count;
  const a = index * 2.399963229728653;
  const r = .25+1.65*Math.sqrt(t);
  const jitter = Math.sin(index*12.9898)*.16;
  switch(kind) {
    case 'orbit': return [r*Math.cos(a),r*Math.sin(a)*.66,Math.sin(a*2)*.36+jitter];
    case 'light': return [-1.9+3.8*t,Math.sin(a)*(.10+t*.57),Math.cos(a)*(.12+t*.5)];
    case 'time': {const slice=index%6;return [(slice-2.5)*.55,Math.cos(a)*.92,Math.sin(a)*.68+(slice-2.5)*.14];}
    case 'space': {const x=(index%16-7.5)*.23;const y=(Math.floor(index/16)%12-5.5)*.23;return [x,y,Math.sin(x*2.6+y*1.8)*.58];}
    case 'mind': {const branch=index%3;const angle=Math.PI/2+branch*2*Math.PI/3;return [r*Math.cos(angle)+Math.cos(a)*.22,r*Math.sin(angle)+Math.sin(a)*.22,Math.sin(a)*.38];}
    case 'connection': {const side=index%2===0?-1:1;return [side*(1.08+Math.cos(a)*r*.43),Math.sin(a)*r*.5,Math.cos(a*2)*.46];}
  }
}

/** 曲线粒子在汇聚完成后精确落到真实网格顶点。写入复用缓冲区，避免逐点分配。 */
export function writeBrandParticle(out: Float32Array, offset: number, origin: Vec3, tx: number, ty: number, tz: number, gather: number, index: number) {
  const stagger = (index%17)/17*.16;
  const t = ease((clamp(gather)-stagger)/(1-stagger));
  const curve = Math.sin(Math.PI*t)*.31;
  const angle = index*2.399963229728653;
  out[offset] = origin[0]+(tx-origin[0])*t+Math.cos(angle)*curve;
  out[offset+1] = origin[1]+(ty-origin[1])*t+Math.sin(angle)*curve;
  out[offset+2] = origin[2]+(tz-origin[2])*t+Math.sin(angle*.7)*curve;
}
