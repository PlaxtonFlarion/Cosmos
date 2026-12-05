/** 独立形态发生路径：位置、表面出生相位与确定性面积采样均不依赖 GPU。 */
type Kind='orbit'|'light'|'time'|'space'|'mind'|'connection';
type Vec=readonly [number,number,number];
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const tau=Math.PI*2;
/** 按三角形面积选择目标，避免端盖或细分密度较高的曲面聚集过多粒子。 */
export function surfaceSampler(positions:ArrayLike<number>,indices:ArrayLike<number>){
  const cumulative:number[]=[];let total=0;
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2];
    const vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];
    total+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)*.5;
    cumulative.push(total);
  }
  function weights(index:number,count:number){
    const target=(index+.5)/count*total;
    let lo=0,hi=cumulative.length-1;
    while(lo<hi){const mid=(lo+hi)>>>1;if(cumulative[mid]<target)lo=mid+1;else hi=mid;}
    const a=indices[lo*3]*3,b=indices[lo*3+1]*3,c=indices[lo*3+2]*3;
    const u=Math.sqrt(((index+.5)*.61803398875)%1),v=((index+.5)*.754877666)%1;
    const w0=1-u,w1=u*(1-v),w2=u*v;
    return {a,b,c,w0,w1,w2};
  }
  function interpolate(values:ArrayLike<number>,{a,b,c,w0,w1,w2}:ReturnType<typeof weights>):Vec{
    return [values[a]*w0+values[b]*w1+values[c]*w2,values[a+1]*w0+values[b+1]*w1+values[c+1]*w2,values[a+2]*w0+values[b+2]*w1+values[c+2]*w2];
  }
  const sample=(index:number,count:number,values:ArrayLike<number>=positions)=>interpolate(values,weights(index,count));
  return Object.assign(sample,{many(index:number,count:number,fields:readonly ArrayLike<number>[]){
    const w=weights(index,count);return fields.map(values=>interpolate(values,w));
  }});
}
/** 连续的局部坐标场避免角度接缝；每章的实体生长方向各不相同。 */
export function surfaceBirth(kind:Kind,x:number,y:number,z:number,part:number){
  const r=Math.hypot(x,y);
  let field:number;
  switch(kind){
    case 'orbit':field=.5+.33*Math.sin(x*2.2+y*1.4+z*2);break;
    case 'light':field=.5+.36*Math.tanh(y*1.9+x*.8);break;
    case 'time':field=.5+.38*Math.tanh(x*2.2-y*.8);break;
    case 'space':field=.5+.32*Math.sin(x*3.1-y*2.3+z*3.5);break;
    case 'mind':field=.15+.65*clamp(r);break;
    case 'connection':field=.5+.36*Math.tanh((part%2===0?x:-x)*2.3);break;
  }
  return .14+.68*clamp(field);
}
/** 每条路径在起终点严格等于原始位置与实际表面目标，曲率随归一化进度消失。 */
export function writeMorphParticle(out:Float32Array,offset:number,kind:Kind,origin:Vec,tx:number,ty:number,tz:number,gather:number,index:number){
  const delay=(index%17)/17*.16;
  const t=ease((clamp(gather)-delay)/(1-delay));
  const pulse=t===0||t===1?0:Math.sin(Math.PI*t);
  const a=index*2.399963229728653;
  const x=origin[0]+(tx-origin[0])*t,y=origin[1]+(ty-origin[1])*t,z=origin[2]+(tz-origin[2])*t;
  let dx=0,dy=0,dz=0;
  switch(kind){
    case 'orbit':{const turn=pulse*.88;dx=x*(Math.cos(turn)-1)-y*Math.sin(turn);dy=x*Math.sin(turn)+y*(Math.cos(turn)-1);dz=.18*pulse*Math.sin(a);break;}
    case 'light':dx=.38*pulse;dy=.42*pulse*Math.sin(a*.8);dz=.22*pulse*Math.cos(a);break;
    case 'time':dx=.32*pulse*Math.sin(t*tau);dy=.16*pulse*Math.sin(a);dz=.42*pulse*((index%6)-2.5)/2.5;break;
    case 'space':dx=.28*pulse*Math.sin(y*3+t*tau);dy=.28*pulse*Math.sin(x*3-t*tau);dz=.46*pulse*Math.cos(a+t*tau);break;
    case 'mind':{const branch=Math.PI/2+index%3*tau/3;dx=.38*pulse*Math.cos(branch);dy=.38*pulse*Math.sin(branch);dz=.16*pulse*Math.cos(a);break;}
    case 'connection':dx=(index%2===0?1:-1)*.48*pulse;dy=.28*pulse*Math.sin(a);dz=.24*pulse*Math.sin(a*.7);break;
  }
  out[offset]=x+dx;out[offset+1]=y+dy;out[offset+2]=z+dz;
}
