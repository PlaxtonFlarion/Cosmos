import {test} from 'node:test';
import assert from 'node:assert/strict';
import {packSigned,unpackSigned,offsetRange} from '../src/engine/vertex-packing.ts';
test('对称 normalized SHORT 边界、位移与法线误差、异常范围拒绝',()=>{
  for(const range of [offsetRange,1]){
    const input=Float32Array.from({length:65535},(_,i)=>(i/32767-1)*range);
    const packed=packSigned(input,range),decoded=unpackSigned(packed,range);
    assert.equal(packed[0],-32767);assert.equal(packed.at(-1),32767);assert.equal(packed[32767],0);
    assert.equal(decoded[0],-range);assert.equal(decoded.at(-1),range);
    assert.equal(packed.byteLength,input.byteLength/2);
    for(let i=0;i<input.length;i++)assert.ok(Math.abs(decoded[i]-input[i])<=range/65534+1e-7);
    assert.throws(()=>packSigned([range+.01],range));assert.throws(()=>packSigned([NaN],range));
  }
  assert.throws(()=>packSigned([0],0));
});
test('确定性单位法线压缩后角度误差不超过 0.003 度',()=>{
  for(let i=0;i<5000;i++){
    const z=2*(i+.5)/5000-1,a=i*2.399963229728653,r=Math.sqrt(1-z*z),n=[r*Math.cos(a),r*Math.sin(a),z];
    const decoded=unpackSigned(packSigned(n)),length=Math.hypot(...decoded);
    const dot=n.reduce((sum,v,j)=>sum+v*decoded[j]/length,0);
    assert.ok(Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI<.003);
  }
});
