import type {BrandKind} from './brand-timeline.ts';

/** 六部微缩电影共用画幅与固定图层，但各自拥有独立的空间、造型和运动规律。 */
type Point=[number,number];
export const miniatureLayers=['shadow','surface','inlay','accent','structure','edge','energy','spark','foreground'] as const;
type Layer=typeof miniatureLayers[number];
export const miniatureTitles={
  orbit:'潮汐 · 事件视界',light:'色散 · 光之标本',time:'回溯 · 精密时窗',
  space:'编织 · 空间织机',mind:'抉择 · 可能性之门',connection:'共振 · 双星握手',
} as const satisfies Record<BrandKind,string>;
const tau=2*Math.PI,clamp=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const ease=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const pair=([x,y]:Point)=>Math.round(x*10)/10+' '+Math.round(y*10)/10;
const trace=(points:Point[],close=false)=>'M'+points.map(pair).join('L')+(close?'Z':'');
const disc=(x:number,y:number,rx:number,ry:number)=>'M'+pair([x-rx,y])+'a'+pair([rx,ry])+' 0 1 0 '+pair([2*rx,0])+'a'+pair([rx,ry])+' 0 1 0 '+pair([-2*rx,0])+'Z';
const dot=(p:Point)=>'M'+pair(p)+'h.1';
const range=(n:number)=>Array.from({length:n},(_,i)=>i);
/** 各镜头的光轴角度、扫光位置和曝光峰值。与几何共用相位，倒放不累积误差。 */
export function miniatureOptics(kind:BrandKind,raw:number){
  const p=clamp(raw),s=ease(p),pulse=Math.sin(Math.PI*p)**2;
  let angle:number,travel:number,exposure:number;
  switch(kind){
    case 'orbit':angle=-36+72*s;travel=38*(s-.5);exposure=.72+.28*pulse;break;
    case 'light':angle=-24+30*s;travel=80*(s-.5);exposure=.60+.40*ease(p*1.7);break;
    case 'time':angle=-18-24*Math.sin(p*tau)+8*s;travel=52*(ease(p/.67)-ease((p-.67)/.33)-.5);exposure=.68+.32*pulse;break;
    case 'space':angle=22-44*s;travel=36*Math.sin(p*tau);exposure=.76+.24*pulse;break;
    case 'mind':angle=-45+70*ease((p-.55)/.45);travel=54*(s-.5);exposure=.60+.40*ease((p-.44)/.56);break;
    case 'connection':angle=16*Math.cos(p*Math.PI);travel=34*Math.sin(p*tau);exposure=.72+.28*s;break;
  }
  return {angle:Math.round(angle*10)/10,travel:Math.round(travel*10)/10,exposure:Math.round(exposure*1000)/1000};
}
/** 静态首屏与实时更新使用同一光轴变换契约。 */
export function miniatureLightTransform({angle,travel}:ReturnType<typeof miniatureOptics>,index:number){
  return `translate(${travel*(index===1?-.5:1)} 0) rotate(${index===1?-angle:angle} 160 100)`;
}
/** 连续的二维摄影取景：整组共用同一变换，保留物体接触点与遮挡。 */
export function miniatureCamera(kind:BrandKind,raw:number){
  const p=clamp(raw),s=ease(p),pulse=Math.sin(Math.PI*p)**2;
  const [dx,dy,roll,zoom]=({orbit:[-5,1,-2,.055],light:[-6,-2,1,.045],time:[6,2,-1.5,.035],space:[0,-4,2,.045],mind:[-5,-2,.8,.055],connection:[0,3,-1,.035]})[kind];
  const n=(v:number)=>Math.round(v*1000)/1000;
  return [n(dx*(2*s-1)),n(dy*pulse),n(roll*(2*s-1)),n(.94+zoom*pulse)] as const;
}
export function miniatureCameraTransform([x,y,r,z]:ReturnType<typeof miniatureCamera>){
  return `translate(${160+x} ${100+y}) rotate(${r}) scale(${z}) translate(-160 -100)`;
}
export function miniatureFrame(kind:BrandKind,raw:number,compact=false):Record<Layer,string>{
  // 首屏保留完整材质层，以较少采样点输出静态矢量；交互帧恢复正常细分。
  const samples=(fn:(t:number)=>Point,n=24)=>{
    n=compact?Math.max(3,Math.ceil(n*.25)):n;
    return Array.from({length:n+1},(_,i)=>fn(i/n));
  };
  const line=(fn:(t:number)=>Point,n=24)=>trace(samples(fn,n));
  const band=(fn:(t:number)=>Point,width:(t:number)=>number,n=24)=>{
    // 每个截面只求值一次中心与切线，两侧共享同一法向，避免重复采样。
    const left:Point[]=[],right:Point[]=[];
    const count=compact?Math.max(3,Math.ceil(n*.25)):n;
    for(let i=0;i<=count;i++){
      const t=i/count,[x,y]=fn(t),a=fn(Math.max(0,t-.001)),b=fn(Math.min(1,t+.001));
      const dx=b[0]-a[0],dy=b[1]-a[1],w=width(t)/(Math.hypot(dx,dy)||1);
      left.push([x-dy*w,y+dx*w]);right.push([x+dy*w,y-dx*w]);
    }
    return trace(left.concat(right.reverse()),true);
  };
  const p=clamp(raw),s=ease(p),out=Object.fromEntries(miniatureLayers.map(k=>[k,''])) as Record<Layer,string>;
  switch(kind){
    case 'orbit': {
      // 黑洞不是同心圆：前后吸积盘、偏心引力透镜与撕裂的双臂。
      const rupture=Math.sin(Math.PI*ease((p-.48)/.44))**2;
      const core=18+9*s-7*rupture;
      const spiral=(arm:number,t:number):Point=>{
        const radius=core+12+96*t*(1-.17*s)+rupture*12*Math.sin(t*Math.PI),angle=arm*Math.PI+3.2*t+p*4+rupture*Math.sin(t*8)*.8;
        return [160+radius*Math.cos(angle),102+radius*.43*Math.sin(angle)-radius*Math.cos(angle)*.23];
      };
      const ring=(t:number,rx:number,ry:number):Point=>[160+rx*Math.cos(t*tau),102+ry*Math.sin(t*tau)-rx*Math.cos(t*tau)*.23];
      out.shadow=disc(160,102,core+10,core+6);
      for(const j of [0,1]){
        const arm=(t:number)=>spiral(j,t);
        out.surface+=band(arm,t=>mix(10,2,t)*(1-.4*rupture),32);
        out.structure+=line(arm,32);
        const q=1-.85*s+.12*rupture;
        out.energy+=band(t=>arm(clamp(q+(t-.5)*.24)),t=>3*Math.sin(Math.PI*t),12);
        out.spark+=dot(arm(q));
      }
      out.inlay=band(t=>ring(.07+.45*t,core+22,core*.68),t=>2+4*Math.sin(Math.PI*t),24);
      out.accent=band(t=>ring(.55+.39*t,core+27,core*.9),t=>1+3*Math.sin(Math.PI*t),24);
      out.edge=line(t=>ring(t,core+7,core*.9),40);
      // 事件视界遮挡背面的流线，最后再绘制前方掠过的薄光带。
      out.foreground=disc(160,102,core,core*.85);
      out.spark+=dot([160+core*.8,102-core*.6]);
      // 近侧光弧放在暗核以外，保留清晰的事件视界轮廓。
      out.edge+=line(t=>ring(.08+.36*t,core+14,core*.68),24);
      break;
    }
    case 'light': {
      // 光学标本：一块错切晶体，入射窄束、三段有面积的连续色谱和凝结的观测面。
      const x=113+15*s,reach=30+110*ease(p*1.5),focus=ease((p-.58)/.42),dispersion=Math.sin(Math.PI*ease(p*1.25))**2;
      const tilt=12*Math.sin(Math.PI*p),apex:Point=[x+tilt,23],left:Point=[x-38,145],right:Point=[x+40,163],joint:Point=[x+57-tilt*.5,108];
      out.shadow=trace([apex,joint,right,left],true);
      out.surface=trace([apex,joint,[x+1,112],left],true);
      out.inlay=trace([apex,[x+1,112],right,joint],true);
      out.accent=trace([left,[x+1,112],right],true);
      const beam=(i:number,t:number):Point=>[x+31+reach*t,112+(i-2)*(13+15*s+12*dispersion)*t*(1-.62*focus*t)-10*Math.sin(Math.PI*t)];
      for(const i of range(5)){
        const ray=(t:number)=>beam(i,t);
        out[i<2?'energy':i===2?'surface':'accent']+=band(ray,t=>1.5+4*t*(1-focus*.65),18);
        out.structure+=line(ray,16);
        const end=ray(1);
        out.spark+=dot(end);
        out.edge+=disc(end[0],end[1],1.4,5+3*focus);
      }
      out.energy+=band(t=>[12+(x+2-12)*t,112],()=>2.3,4);
      out.edge+=trace([apex,joint,right,left],true)+trace([apex,[x+1,112],right]);
      out.foreground=trace([[x-4,37],[x+14,76],[x+6,90]],true);
      break;
    }
    case 'time': {
      // 五枚精密时窗沿斜向景深展开；每片保存不同的切片位置，回溯时逆序读取。
      const rewind=ease((p-.67)/.33),unfold=ease(p/.67),cursor=4*(unfold-.86*rewind);
      for(const i of range(5)){
        const spread=28+24*unfold-14*rewind;
        const x=160+(i-2)*spread-27,y=110-(i-2)*(10+8*unfold)+8*Math.sin(i*.9+p*3);
        const active=ease(1-Math.abs(i-cursor)/1.25),w=49+9*active,h=65+21*active,skew=13+11*unfold-8*rewind;
        const frame:Point[]=[[x,y-h/2],[x+w,y-h/2-skew],[x+w,y+h/2-skew],[x,y+h/2]];
        out.shadow+=trace(frame,true);
        out.surface+=trace([[x+4,y-h/2+7],[x+w-4,y-h/2-skew+7],[x+w-4,y+h/2-skew-7],[x+4,y+h/2-7]],true);
        out.edge+=trace(frame,true);
        const cx=x+w*.5,cy=y-skew*.5,r=13+4*active,read=clamp((i+.5)/5+.25*Math.sin(p*tau));
        // 每个时窗是一枚有厚度的切片：斜切外缘、内侧阴面与可逆读取线。
        const cut=(u:number,v:number):Point=>[cx+u*r,cy+(v-u*.24)*r];
        out.inlay+=trace([cut(-1,-.72),cut(.7,-1),cut(1,.72),cut(-.7,1)],true);
        const offset=mix(-.65,.65,read);
        out.foreground+=trace([cut(offset-.12,-.65),cut(offset+.12,-.73),cut(offset+.12,.61),cut(offset-.12,.69)],true);
        out.edge+=trace([cut(-.7,1),cut(-.44,.72),cut(.78,.48),cut(1,.72)]);
        out.structure+=trace([cut(-.68,-.43),cut(.68,-.43)]);
        for(const k of [0,1,2])out.structure+=trace([[x+7+k*15,y+h/2-4-k*skew/3],[x+12+k*15,y+h/2-4-k*skew/3]]);
        const exposure=active;
        out.energy+=band(t=>[x+6+(w-12)*t,y-h/2+5-skew*t],()=>.25+2.2*exposure,4);
        out.spark+=dot(cut(offset,-1.12));
      }
      out.accent=band(t=>[14+284*t,173-57*t+6*Math.sin(4*t-p*5)],()=>2,24);
      break;
    }
    case 'space': {
      // 空间织机：实体经纬带先翘曲、再穿插、最后锁定，交替露出不同材质表面。
      const fold=Math.sin(Math.PI*p),project=(u:number,v:number):Point=>{
        const z=fold*35*Math.sin(3*u+v-p*2)*Math.cos(2.8*v)+18*s*u*v;
        const perspective=1/(1+.12*v+.0015*z);
        return [160+(u*91+v*37)*perspective,101+(v*49-u*23-z)*perspective];
      };
      const path=(i:number,axis:number,t:number):Point=>{
        const n=-1+i*.5;return axis?project(n,t*2-1):project(t*2-1,n);
      };
      for(const axis of [0,1])for(const i of range(5)){
        const fn=(t:number)=>path(i,axis,t);
        // 下穿段实际断开，上穿段保持连续；同一交点恰有一条带在上方。
        let start=0;
        const emit=(end:number)=>{
          if(end<=start)return;
          const segment=(t:number)=>fn(mix(start,end,t));
          out[axis?'inlay':'surface']+=band(segment,t=>4+2*Math.sin(Math.PI*mix(start,end,t)),12);
          out.structure+=line(segment,12);
          out.edge+=line(segment,12);
        };
        for(const j of range(5)){
          const center=j/4;
          if((i+j+axis)%2===0)out.accent+=band(t=>fn(clamp(center+(t-.5)*.14)),()=>5.2,8);
          else{emit(center-.065);start=center+.065;}
        }
        emit(1);
        const k=axis?1-ease(p*1.15-i*.03):ease(p*1.15-i*.03);
        out.energy+=band(t=>fn(clamp(k+(t-.5)*.12)),()=>1.5,8);
        out.spark+=dot(fn(k));
      }
      out.shadow=trace([project(-1,-1),project(1,-1),project(1,1),project(-1,1)],true);
      out.foreground=band(t=>project(t*2-1,1),()=>2.2,24);
      break;
    }
    case 'mind': {
      // 可见的推演树汇入一座实体晶门；未选分支止于门内，唯一选中路径伸向外部。
      const choice=ease((p-.44)/.36),open=ease((p-.72)/.28),gate=203,center:Point=[168,102];
      const diamond=(x:number,y:number,rx:number,ry:number):Point[]=>[[x-rx,y],[x,y-ry],[x+rx,y],[x,y+ry]];
      out.shadow=trace(diamond(168,102,51,77),true);
      const gap=18*open;
      out.surface=trace([[117-gap*.5,102],[168-gap,25+7*open],[168-gap,102],[168-gap,179-7*open]],true);
      out.inlay=trace([[168+gap,25+7*open],[219+gap*.5,102],[168+gap,102]],true);
      out.accent=trace([[168+gap,102],[219+gap*.5,102],[168+gap,179-7*open]],true);
      for(const i of range(7)){
        const y=28+i*25,join=(i<3?61:i>3?143:102);
        const branch=(t:number):Point=>t<.5?[16+116*t,mix(y,join,ease(t*2))]:[74+188*(t-.5),mix(join,102,ease((t-.5)*2))];
        out.structure+=line(t=>branch(t*(1-(i===3?0:choice*.18))),20);
        out.spark+=dot(branch(clamp(p*1.6)*(1-(i===3?0:choice*.18))));
        const end=168+(i===3?126*open:(25-22*choice));
        const path=(t:number):Point=>[168+(end-168)*t,102+(y-102)*Math.sin(Math.PI*t)*.65];
        out.edge+=line(path,18);
      }
      out.energy=band(t=>[16+152*t,102],()=>1.8,4)+band(t=>[168+(16+110*open)*t,102],()=>2.8,4);
      const aperture=5+23*open,hinge=14*open;
      out.foreground=trace([[gate-5-hinge,49],[gate+5-hinge,49],[gate+5,102-aperture],[gate-5,102-aperture]],true)+trace([[gate-5,102+aperture],[gate+5,102+aperture],[gate+5-hinge,155],[gate-5-hinge,155]],true);
      out.spark+=dot(center)+dot([184+110*open,102]);
      break;
    }
    case 'connection': {
      // 双星以独立偏心外壳旋转，连接由信标相遇变为双向实体光桥。
      const a:Point=[65+24*s,112-9*s],b:Point=[255-24*s,91+9*s],connect=ease((p-.15)/.65);
      for(const [i,star] of [a,b].entries()){
        const shell=(t:number,k:number):Point=>{const angle=t*tau+p*(i?2:-2),r=(26+k*9)*(1+.10*Math.cos(3*angle+i))*(1+(i?-.10:.10)*(1-connect));return [star[0]+r*Math.cos(angle),star[1]+r*.83*Math.sin(angle)];};
        out.shadow+=disc(star[0],star[1],31,28);
        out[i?'inlay':'surface']+=trace(samples(t=>shell(t,0),32),true);
        out.accent+=band(t=>shell(.05+.48*t,1),t=>2+3*Math.sin(Math.PI*t),20);
        out.edge+=line(t=>shell(t,1),32);
        out.foreground+=disc(star[0]+(i?5:-5),star[1]+2,15,17);
        out.spark+=dot(shell(p,1));
      }
      for(const sign of [-1,1]){
        const bridge=(t:number):Point=>[mix(a[0],b[0],t),mix(a[1],b[1],t)+sign*32*Math.sin(Math.PI*t)*(1-.25*s)];
        out.structure+=line(t=>bridge(sign===1?t*connect:1-t*connect),24);
        out[sign===1?'surface':'inlay']+=band(t=>bridge(sign===1?t*connect:1-t*connect),t=>.4+3.5*Math.sin(Math.PI*t)*connect,24);
        const q=sign===1?connect:1-connect;
        const front=(t:number)=>bridge(sign===1?Math.min(q,clamp(q+(t-.5)*.16)):Math.max(q,clamp(q+(t-.5)*.16)));
        out.energy+=band(front,t=>(.3+2*Math.sin(Math.PI*t))*connect,12);
        out.spark+=dot(bridge(q));
      }
      break;
    }
  }
  return out;
}
