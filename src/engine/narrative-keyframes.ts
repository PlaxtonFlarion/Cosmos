import {narrativeProgress} from './narrative-progress.ts';

export type GravityKeyframe={
  particles:{x:number;y:number;r:number;opacity:number}[];
  orbits:{rx:number;ry:number}[];
  core:number;haloRadius:number;aura:number;diskRx:number;diskRy:number;diskOpacity:number;tiltDegrees:number;
};
export type LightKeyframe={
  energy:number;beamEnd:number;detectorOpacity:number;
  wavefronts:{x:number;radius:number;opacity:number}[];
};
export type SpaceKeyframe={nodes:{x:number;y:number}[];weave:number};
export type SceneKeyframes<T,S extends string=string>={stages:readonly S[];frames:readonly T[]};

/** 运行时仅插值构建期生成的固定关键帧；不重新构造场域预设。 */
export const columns = 5;
export const rows = 4;
export const spaceEdges = Array.from({ length: columns * rows }, (_, i) => [
  ...(i % columns < columns - 1 ? [{ from: i, to: i + 1 }] : []),
  ...(Math.floor(i / columns) < rows - 1 ? [{ from: i, to: i + columns }] : []),
]).flat();

export function interpolateGravity<S extends string>(track:SceneKeyframes<GravityKeyframe,S>,progress:number) {
  const {stages,frames:keyframes}=track;
  const { index, stageIndex, mix } = narrativeProgress(progress, keyframes.length);
  const a = keyframes[index];
  const b = keyframes[index + 1];
  return {
    stage: stages[stageIndex],
    particles: a.particles.map((p, i) => ({
      x: mix(p.x, b.particles[i].x), y: mix(p.y, b.particles[i].y),
      r: p.r, opacity: p.opacity,
    })),
    orbits: Array.from({ length: 4 }, (_, i) => {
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

export function gravityDiskTransform(frame: { diskRx: number; diskRy: number; tiltDegrees: number }) {
  return `translate(240 120) rotate(${frame.tiltDegrees.toFixed(3)}) scale(${frame.diskRx.toFixed(3)} ${frame.diskRy.toFixed(3)})`;
}

export function interpolateLight<S extends string>(track:SceneKeyframes<LightKeyframe,S>,progress:number) {
  const {stages,frames:frames}=track;
  const { index, stageIndex, mix } = narrativeProgress(progress, frames.length);
  const a = frames[index];
  const b = frames[index + 1];
  return {
    stage: stages[stageIndex],
    energy: mix(a.energy, b.energy),
    beamEnd: mix(a.beamEnd, b.beamEnd),
    detectorOpacity: mix(a.detectorOpacity, b.detectorOpacity),
    wavefronts: Array.from({ length: 5 }, (_, i) => {
      const left = a.wavefronts[i];
      const right = b.wavefronts[i];
      return {
        x: mix(left?.x ?? right?.x ?? 48, right?.x ?? left?.x ?? 48),
        radius: mix(left?.radius ?? right?.radius ?? 12, right?.radius ?? left?.radius ?? 12),
        opacity: mix(left?.opacity ?? 0, right?.opacity ?? 0),
      };
    }),
  };
}

export function lightOptics(frame: { beamEnd: number; energy: number; detectorOpacity: number }) {
  const reach = (frame.beamEnd - 48) / 374;
  const width = 8 + 34 * reach;
  const middle = 48 + (frame.beamEnd - 48) * 0.52;
  const n = (value: number) => value.toFixed(3);
  return {
    width,
    envelopePath: `M48 120 Q${n(middle)} ${n(120 - width * .35)} ${n(frame.beamEnd)} ${n(120 - width)} L${n(frame.beamEnd)} ${n(120 + width)} Q${n(middle)} ${n(120 + width * .35)} 48 120 Z`,
    envelopeOpacity: frame.energy * .65,
    receiverRadius: 18 + 22 * frame.detectorOpacity,
  };
}

export function interpolateSpace<S extends string>(track:SceneKeyframes<SpaceKeyframe,S>,progress:number) {
  const {stages,frames:frames}=track;
  const { index, stageIndex, mix } = narrativeProgress(progress, frames.length);
  const a = frames[index];
  const b = frames[index + 1];
  return {
    stage: stages[stageIndex],
    nodes: a.nodes.map((node, i) => ({ x: mix(node.x, b.nodes[i].x), y: mix(node.y, b.nodes[i].y) })),
    weave: mix(a.weave, b.weave),
  };
}

export function spaceSurface(frame: { nodes: { x: number; y: number }[]; weave: number }) {
  const paths = ['', ''];
  for (let row = 0; row < rows - 1; row++) {
    for (let col = 0; col < columns - 1; col++) {
      const i = row * columns + col;
      const points = [i, i + 1, i + columns + 1, i + columns].map(index => frame.nodes[index]);
      paths[(row + col) % 2] += points.map((p, j) => `${j === 0 ? 'M' : 'L'}${p.x.toFixed(3)} ${p.y.toFixed(3)}`).join(' ') + ' Z ';
    }
  }
  return { paths: paths.map(path => path.trim()), opacity: frame.weave * .72 };
}
