import {horizonTravelAt,horizonFlowLayers} from '../src/engine/horizon-constellation.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';

// 验证光学包络的数学边界；实际 GLSL 编译和像素证据仍由浏览器测试独立提供。
function smooth(a,b,v){const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);}
const weight=footprint=>1-smooth(.35,.95,footprint);
function star(h,aa,d){
  const r=.035+.045*h;
  const inner=Math.max(0,r-aa),outer=Math.min(.15,r+aa),span=outer-inner;
  const flux=Math.min(1,r*r/(inner*outer+.3*span*span));
  const point=(1-smooth(inner,outer,d))*flux*(h>=.76?1:0)*(.5+.5*h);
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
  const layers=[[154,.0032,.22],[78,.005,.28],[39,.0076,.34]];
  for(const [scale,speed,slope] of layers){
    const phase=scale*.03;
    const journey=t=>t+2*(Math.sin(t*.045+phase)-Math.sin(phase));
    const shear=(y,t)=>.012*speed/.0076*(Math.sin(y*3+t*.035)-Math.sin(y*3));
    for(const axis of [1,slope]){
      const rate=scale*speed*axis;
      for(const p of [-3,-.7,.13,1.1,7]){
        for(const t of [0,.25,1,5,10,180,3600,86400]){
          const travel=journey(t)*rate,q=p*scale-mod(travel,2048);
          const unwrapped=p*scale-travel;
          assert.ok(Math.abs(mod(q-unwrapped+1024,2048)-1024)<1e-8);
          const velocity=(journey(t+.01)-journey(t))/.01;
          assert.ok(velocity>=.91-1e-7&&velocity<=1.09+1e-7);
          assert.ok(Math.abs(shear(p,t))<=.024*speed/.0076+1e-12);
          assert.ok(Math.abs(shear(p,t+.01)-shear(p,t))<=.00042*speed/.0076*.01+1e-12);
        }
      }
    }
  }
  assert.ok(layers[0][1]*1.146<layers[1][1]*.854&&layers[1][1]*1.146<layers[2][1]*.854);
});

test('天穹流年星体的低频明暗错峰、有界且保持网格身份',()=>{
  const life=(x,y,t)=>{
    const amplitude=.16+.46*smooth(.72,.86,y);
    return 1-amplitude*(.5+.5*Math.cos(t*(.055+.045*x)+y*6.2831853));
  };
  for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
    const x=.15+.7*i/20,y=.15+.7*j/20;
    for(let t=0;t<=240;t+=.5){
      const v=life(x,y,t);
      assert.ok(v>=.38-1e-12&&v<=1);
      assert.ok(Math.abs(life(x,y,t+.016)-v)<.0005);
    }
  }
  assert.notEqual(life(.2,.2,10),life(.8,.8,10));
  assert.ok(life(.5,.2,0)>=.84);
  // 粗足迹仍向原积分光量收束，不把星体明暗变化放大成整片背景闪烁。
  for(const v of [.38,.62,1])assert.equal(v*(1-smooth(.18,.5,.5))+.0039*smooth(.18,.5,.5),.0039);
});

test('短曝光延展仅在迁移反方向产生微光，保持星核、网格边界和粗足迹',()=>{
  for(const [scale,speed,slope] of [[154,.0032,.22],[78,.005,.28],[39,.0076,.34]]){
    const norm=Math.hypot(1,slope),dx=1/norm,dy=slope/norm;
    for(const aa of [.004,.015,.04,.08,.12,.18,.25,.32,.5]){
      const shutter=Math.min(.045,scale*speed*.12)*(1-smooth(.12,.32,aa));
      assert.ok(shutter>=0&&shutter<=.045);
      if(aa>=.32)assert.equal(shutter,0);
      for(const h of [.76,.88,1]){
        const r=.035+.045*h,inner=Math.max(0,r-aa),outer=Math.min(.15,r+aa);
        for(let i=0;i<=300;i++){
          const x=(i-150)/1000;
          for(const across of [0,.03,.08,.15]){
            const ox=x*dx-across*dy,oy=x*dy+across*dx,d=Math.hypot(ox,oy);
            const core=1-smooth(inner,outer,d);
            const lag=Math.max(0,Math.min(shutter,-(ox*dx+oy*dy)));
            const trail=1-smooth(inner,outer,Math.hypot(ox+dx*lag,oy+dy*lag));
            const exposure=core+.24*Math.max(0,trail-core)*(1-smooth(.105,.15,d));
            assert.ok(exposure>=core-1e-12&&exposure<=1+1e-12);
            if(x>=0||shutter===0||d>=.15)assert.ok(Math.abs(exposure-core)<1e-12);
          }
        }
      }
    }
  }
});

test('双精度迁移分离整格与小数，长时相位仍保持局部精度',()=>{
  const mod=(v,n)=>((v%n)+n)%n;
  for(let layer=0;layer<3;layer++){
    const [scale,speed,slope]=horizonFlowLayers[layer];
    for(const base of [0,3600,86400,864000,31536000]){
      for(let i=0;i<=1200;i++){
        const t=base+i/60,phase=scale*.03;
        const journey=t+2*(Math.sin(t*.045+phase)-Math.sin(phase));
        const expected=[journey*scale*speed,journey*scale*speed*slope];
        const travel=horizonTravelAt(t,layer).map(Math.fround);
        for(let axis=0;axis<2;axis++){
          assert.ok(travel[axis]>=0&&travel[axis]<2048);
          assert.ok(travel[axis+2]>=0&&travel[axis+2]<=1);
          const error=Math.abs(mod(travel[axis]+travel[axis+2]-expected[axis]+1024,2048)-1024);
          assert.ok(error<1e-7);
        }
      }
    }
  }
});

test('平滑星核径向积分守恒，像素足迹变化不再额外削弱光量',()=>{
  for(let j=0;j<=24;j++){
    const r=.035+.045*(.76+j*.01),target=Math.PI*r*r;
    for(let k=0;k<=100;k++){
      const aa=.004+k*.005,inner=Math.max(0,r-aa),outer=Math.min(.15,r+aa),span=outer-inner;
      const flux=Math.min(1,r*r/(inner*outer+.3*span*span));
      let integral=0;
      const dr=outer/600;
      for(let i=0;i<600;i++){
        const d=(i+.5)*dr;
        integral+=(1-smooth(inner,outer,d))*flux*2*Math.PI*d*dr;
      }
      assert.ok(flux>0&&flux<=1);
      assert.ok(Math.abs(integral/target-1)<.001);
    }
  }
});

test('星云透射保持前后层次、渐显边界及色度',()=>{
  for(let i=0;i<=100;i++)for(let j=0;j<=100;j++){
    const density=i/100,envelope=j/100;
    for(const arrival of [0,.25,.5,.75,1]){
      const far=1-.42*envelope*arrival*density,mid=1-.45*(1-far),near=1;
      assert.ok(far>=.58-1e-12&&far<=mid&&mid<=near);
      if(density===0||envelope===0||arrival===0)assert.equal(far,1);
      const next=1-.42*envelope*arrival*Math.min(1,density+.01);
      assert.ok(next<=far+1e-12&&far-next<=.0042+1e-12);
      const rgb=[.45,.60,.86].map(v=>v*far);
      assert.ok(Math.abs(rgb[0]*.86-rgb[2]*.45)<1e-12);
    }
  }
});
