import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {brandKinds} from '../src/engine/brand-timeline.ts';
import {miniatureFrame} from '../src/engine/voyage-miniatures.ts';
import {compactMiniaturePath} from '../src/content/miniature-path.ts';
function restore(path){
  // 仅解码本编码器生成的 M + 隐式 L/l 坐标序列，其他 SVG 命令原样保留。
  const number=/-?(?:\d+(?:\.\d+)?|\.\d+)/g;
  return path.replace(/M(-?(?:\d+(?:\.\d+)?|\.\d+)[ -]?(?:\d+(?:\.\d+)?|\.\d+))([Ll])([-\d. ]+)/g,(_,start,command,steps)=>{
    let [x,y]=start.match(number).map(v=>Math.round(Number(v)*10));
    const values=steps.match(number).map(v=>Math.round(Number(v)*10));let out='M'+x/10+' '+y/10;
    for(let i=0;i<values.length;i+=2){
      x=command==='l'?x+values[i]:values[i];y=command==='l'?y+values[i+1]:values[i+1];
      out+='L'+x/10+' '+y/10;
    }
    return out;
  });
}
test('六章初始矢量无损往返，保留弧线、点、闭合路径与精度',()=>{
  const untouched='M4 3a2 1 0 1 0 4 0a2 1 0 1 0 -4 0ZM3 2h.1';
  assert.equal(compactMiniaturePath(untouched),untouched);
  for(const kind of brandKinds)for(let i=0;i<=240;i++){
    for(const path of Object.values(miniatureFrame(kind,i/240,true)))assert.equal(restore(compactMiniaturePath(path)),path);
  }
});
test('六章实际首屏相位 Gzip 路径子集节省至少 500 B，不降低静态细分',()=>{
  const phases=[.5,1/3,2/3,2/3,2/3,1];
  const paths=brandKinds.flatMap((kind,i)=>Object.values(miniatureFrame(kind,phases[i],true)));
  const bytes=values=>gzipSync(values.join('" d="')).length;
  const original=bytes(paths),packed=bytes(paths.map(compactMiniaturePath));
  assert.ok(original-packed>=500,`${original} → ${packed}`);
});

test('隐式重复、负号分隔与十分之一坐标保持准确',()=>{
  for(const path of ['M0.1 -0.2L-0.3 0.4L0.5 -0.6Z','M10 2L10 3L10 4L10 5','M-10 -12L-11 -13L-12 -14']){
    assert.equal(restore(compactMiniaturePath(path)),path);
    assert.ok(compactMiniaturePath(path).length<path.length);
  }
});
