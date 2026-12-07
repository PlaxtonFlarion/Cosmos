import {test} from 'node:test';
import assert from 'node:assert/strict';

// 验证光学包络的数学边界；实际 GLSL 编译和像素证据仍由浏览器测试独立提供。
function smooth(a,b,v){const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);}
const weight=footprint=>1-smooth(.35,.95,footprint);
function star(h,aa,d){
  const r=.035+.045*h;
  const point=(1-smooth(Math.max(0,r-aa),Math.min(.15,r+aa),d))*Math.min(1,r*r/(aa*aa))*(h>=.76?1:0)*(.5+.5*h);
  const blend=smooth(.18,.5,aa);
  return point*(1-blend)+.0039*blend;
}
test('星云倍频过滤连续、有界，粗足迹回归中性密度',()=>{
  let previous=1;
  for(let i=0;i<=2000;i++){
    const footprint=i/1000,w=weight(footprint);
    assert.ok(w>=0&&w<=1&&w<=previous+1e-12);
    assert.ok(Math.abs(w-previous)<.003);
    previous=w;
    for(let octave=0;octave<5;octave++){
      const k=weight(footprint*2.03**octave);
      assert.ok(k<=w+1e-12);
      for(const n of [0,.5,1]){
        const density=.5+(n-.5)*k;
        assert.ok(density>=0&&density<=1);
        if(footprint*2.03**octave>=.95)assert.equal(density,.5);
      }
    }
  }
  assert.equal(weight(.35),1);assert.equal(weight(.95),0);
});
test('星核网格边缘与粗足迹连续收束，不随随机种子跳变',()=>{
  for(let i=0;i<=500;i++){
    const aa=.004+i*.001;
    const boundary=star(0,aa,.15);
    for(let j=0;j<=100;j++){
      const h=j/100,r=.035+.045*h;
      assert.ok(Math.min(.15,r+aa)>Math.max(0,r-aa));
      assert.ok(Math.abs(star(h,aa,.15)-boundary)<1e-12);
      const center=star(h,aa,0);
      assert.ok(center>=0&&center<=1);
      if(aa>=.5)assert.equal(center,.0039);
    }
  }
});

test('正文光量压缩保留暗部、色度和外围，并保持亮度单调',()=>{
  const compress=(rgb,p)=>{
    const peak=Math.max(...rgb),excess=Math.max(0,peak-.045);
    return rgb.map(v=>v/(1+p*excess*5));
  };
  for(const p of [0,.22,.44,.66,.88]){
    let previous=0;
    for(let i=0;i<=2000;i++){
      const peak=i/1000,rgb=[peak,.7*peak,.3*peak],out=compress(rgb,p);
      assert.ok(out.every((v,j)=>Number.isFinite(v)&&v>=0&&v<=rgb[j]+1e-12));
      assert.ok(out[0]>=previous-1e-12);
      assert.ok(Math.abs(out[1]-.7*out[0])<1e-12&&Math.abs(out[2]-.3*out[0])<1e-12);
      if(p===0||peak<=.045)assert.deepEqual(out,rgb);
      previous=out[0];
    }
  }
});

test('天穹流年三层同向迁移，整格周期不重置随机星位',()=>{
  const mod=(v,n)=>((v%n)+n)%n;
  const layers=[[154,.0032],[78,.0046],[39,.0064]];
  for(const [scale,speed] of layers){
    for(const axis of [1,.28]){
      const rate=scale*speed*axis,period=2048/rate;
      for(const p of [-3,-.7,.13,1.1,7]){
        for(const t of [0,.25,1,5,10,180,3600,86400]){
          const q=p*scale-mod(t*rate,2048),next=p*scale-mod((t+period)*rate,2048);
          assert.ok(Math.abs(mod(q-next+1024,2048)-1024)<1e-8);
          assert.ok(Math.abs(mod((q-(p*scale-mod((t+.01)*rate,2048)))+1024,2048)-1024-rate*.01)<1e-8);
        }
      }
    }
  }
  assert.ok(layers[0][1]<layers[1][1]&&layers[1][1]<layers[2][1]);
});
