import type {BrandKind} from './brand-timeline.ts';

// 首页微场景是艺术镜头，不复用详情页的教学示意图。固定画幅与六个图层，任意相位可逆求值。
type Point=[number,number];
type Layer='shadow'|'surface'|'structure'|'edge'|'energy'|'spark';
export const miniatureLayers=['shadow','surface','structure','edge','energy','spark'] as const satisfies readonly Layer[];
export const miniatureTitles={
  orbit:'TIDAL COLLAPSE',light:'SPECTRAL ECHO',time:'FRACTURED MEMORY',
  space:'WOVEN DIMENSIONS',mind:'PROBABILITY GATE',connection:'BINARY HANDSHAKE',
} as const satisfies Record<BrandKind,string>;
const tau=2*Math.PI;
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const round=(n:number)=>Math.round(n*10)/10;
const pair=([x,y]:Point)=>round(x)+' '+round(y);
const trace=(points:Point[],close=false)=>'M'+points.map(pair).join('L')+(close?'Z':'');
const curve=(fn:(t:number)=>Point,n=24)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const line=(fn:(t:number)=>Point,n=24)=>trace(curve(fn,n));
const disc=(x:number,y:number,rx:number,ry:number)=>'M'+pair([x-rx,y])+'a'+round(rx)+' '+round(ry)+' 0 1 0 '+round(2*rx)+' 0a'+round(rx)+' '+round(ry)+' 0 1 0 '+round(-2*rx)+' 0Z';
const dot=(p:Point)=>'M'+pair(p)+'h.1';
const range=(n:number)=>Array.from({length:n},(_,i)=>i);
export function miniatureFrame(kind:BrandKind,raw:number):Record<Layer,string>{
  const p=clamp(raw),s=ease(p),out={shadow:'',surface:'',structure:'',edge:'',energy:'',spark:''};
  switch(kind){
    case 'orbit': {
      // 潮汐坍缩：双臂从离散弧线卷入暗核，失序时撕开，再生成反向的吸积流。
      const breakage=Math.sin(Math.PI*ease((p-.5)/.5))**2;
      const arm=(j:number,t:number,offset=0):Point=>{
        const radius=18+112*t*(1-.22*s)+offset;
        const angle=t*(3.4+3.8*s)+j*Math.PI-p*3.5+breakage*Math.sin(9*t+j)*.6;
        return [160+radius*Math.cos(angle),104+radius*(.38+.12*breakage)*Math.sin(angle)-radius*Math.cos(angle)*.24];
      };
      for(const j of [0,1]){
        const points=curve(t=>arm(j,t,11),32),inner=curve(t=>arm(j,t,-5),32).reverse();
        out.surface+=trace([...points,...inner],true);
        out.structure+=range(3).map(i=>line(t=>arm(j,t,i*6-6),28)).join('');
        out.edge+=line(t=>arm(j,t,11),32);
        const t=.08+.84*(1-s),end=Math.min(1,t+.18);
        out.energy+=line(u=>arm(j,t+(end-t)*u,3),12);
        out.spark+=dot(arm(j,t,3));
      }
      out.shadow=disc(160,104,24-9*s+9*breakage,21-5*s);
      break;
    }
    case 'light': {
      // 光穿过错切棱镜后产生连续谱带，远端干涉纹从零散光痕收束成观测像。
      const x=126+15*s,y=104,slant=12-24*s;
      out.shadow=trace([[x-24,38],[x+40,80],[x+22,166],[x-42,126]],true);
      out.surface=trace([[x-24,38],[x+40,80],[x-12,y],[x-42,126]],true)+trace([[x-12,y],[x+40,80],[x+22,166]],true);
      const focus=ease((p-.55)/.45),reach=.18+.82*ease(p*1.7);
      for(const i of range(7)){
        const k=i-3,beam=(t:number):Point=>[x+22+137*t*reach,104+k*(12+13*s)*t*(1-.62*focus*t)+Math.sin(t*5)*slant*.35];
        const end=beam(1);
        out.structure+=line(beam,16);
        out.surface+=trace([beam(0),...curve(t=>[beam(t)[0],beam(t)[1]+2.1*t],16),...curve(t=>[beam(t)[0],beam(t)[1]-2.1*t],16).reverse()],true);
        out.energy+=line(t=>beam(Math.max(0,.2+s*.63)+t*.14),8);
        out.spark+=dot(end);
        out.edge+=disc(end[0],end[1],2+3*focus,6+2*focus);
      }
      out.energy+='M20 104L'+pair([x-12,y]);
      out.edge+=trace([[x-24,38],[x+40,80],[x+22,166],[x-42,126]],true);
      break;
    }
    case 'time': {
      // 时序底片：五张实体切片穿过斜向深度轨道，光影在回溯段反向移动。
      const rewind=ease((p-.72)/.28),focus=(s-rewind*.8)*4;
      for(const i of range(5)){
        const x=48+i*(37+9*s),y=111-15*i+16*Math.sin(i*.9+p*3);
        const w=43+9*Math.cos((i-focus)*.65),h=62+10*Math.sin(p*5+i);
        const corners:Point[]=[[x,y-h/2],[x+w,y-h/2-19],[x+w,y+h/2-19],[x,y+h/2]];
        out.shadow+=trace(corners,true);
        out.surface+=trace([corners[0],corners[1],[x+w,y-h/2+1],[x,y-h/2+20]],true);
        out.structure+=trace(corners,true);
        const wave=(t:number):Point=>[x+5+(w-10)*t,y-19*t+14*Math.sin(t*5+i*.8-p*7)];
        out.edge+=line(wave,16);
        if(Math.abs(i-focus)<1.3){out.energy+=line(wave,16);out.spark+=dot(wave(.2+.6*rewind));}
      }
      out.energy+=line(t=>[30+250*t,160-71*t+12*Math.sin(6*t-p*5)],24);
      break;
    }
    case 'space': {
      // 空间织机：双组曲面截线围绕鞍点折叠，重编织后展开为连续带。
      const fold=Math.sin(Math.PI*p),twist=(1-s)*1.3+.25;
      const project=(u:number,v:number):Point=>{
        const z=fold*44*Math.sin(u*2.7+twist*v)*Math.cos(v*2.1)+20*s*u*v;
        return [160+u*100+v*35,104+v*53-u*18-z];
      };
      for(const i of range(5)){
        const v=-1+i*.5;
        const a=curve(t=>project(t*2-1,v-.065),24),b=curve(t=>project(t*2-1,v+.065),24).reverse();
        out.surface+=trace([...a,...b],true);
        out.structure+=line(t=>project(t*2-1,v),24);
        out.edge+=line(t=>project(v,t*2-1),24);
        out.energy+=line(t=>project(-1+1.75*s+t*.25,v),8);
        out.spark+=dot(project(-1+1.75*s,v));
      }
      out.shadow=trace(curve(t=>project(t*2-1,-1),24).concat(curve(t=>project(1,t*2-1),24),curve(t=>project(1-t*2,1),24),curve(t=>project(-1,1-t*2),24)),true);
      break;
    }
    case 'mind': {
      // 可能性树：候选轨迹在晶体门前分叉，收束后只有选中通路越过边界。
      const gate=187+15*s,open=ease((p-.62)/.38);
      out.shadow=trace([[148,24],[gate,48],[gate,160],[148,184],[109,160],[109,48]],true);
      out.surface=trace([[148,24],[gate,48],[148,104],[109,48]],true)+trace([[148,104],[gate,160],[148,184],[109,160]],true);
      for(const i of range(5)){
        const y=42+i*31,branch=(t:number):Point=>[21+126*t,y+(104-y)*ease(t)+13*Math.sin(t*Math.PI)*Math.sin(p*6+i)];
        out.structure+=line(branch,20);
        const end=148+(gate-148)*(1-open*(i!==2?1:0));
        out.edge+='M148 104Q'+pair([end-15,y])+' '+pair([end,y]);
        const t=Math.min(1,p*1.8);
        out.spark+=dot(branch(t));
      }
      out.energy=line(t=>[21+127*t,104+10*Math.sin(t*tau)*(1-s)],20)+line(t=>[148+(22+130*open)*t,104-25*open*Math.sin(t*Math.PI)],20);
      out.edge+=trace([[gate,40],[gate,84],[gate+8,104],[gate,124],[gate,168]]);
      out.spark+=dot([148+22+130*open,104]);
      break;
    }
    case 'connection': {
      // 双星握手：独立星壳发生相位同步，双向信号沿弯曲桥面抵达对端。
      const a:Point=[70+32*s,112-12*s],b:Point=[250-32*s,92+12*s],join=ease((p-.16)/.62);
      for(const [i,star] of [a,b].entries()){
        const shell=(t:number,k:number):Point=>{const angle=t*tau+p*(i?2:-2),r=(24+k*7)*(1+.09*Math.sin(angle*3+i));return [star[0]+r*Math.cos(angle),star[1]+r*.72*Math.sin(angle)];};
        out.shadow+=disc(star[0],star[1],21,17);
        out.surface+=trace(curve(t=>shell(t,1),36),true);
        out.edge+=line(t=>shell(t,1),36);out.structure+=line(t=>shell(t,2),36);
        out.spark+=dot(shell(s,2));
      }
      for(const sign of [-1,1]){
        const bridge=(t:number):Point=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+sign*33*Math.sin(Math.PI*t)*(1-.32*s)];
        out.structure+=line(t=>bridge(t*join),24);
        const position=sign===1?s:1-s;
        out.energy+=line(t=>bridge(clamp(position+t*.13-.065)*join),10);
        out.spark+=dot(bridge(position*join));
      }
      out.edge+='M'+pair(a)+'L'+pair([a[0]+(b[0]-a[0])*join,a[1]+(b[1]-a[1])*join]);
      break;
    }
  }
  return out;
}
