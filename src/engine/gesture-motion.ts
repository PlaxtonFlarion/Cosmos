/** 短时输入历史：直接位移不滤波，只在松手时估算速度。 */
type Sample={x:number;y:number;at:number};
export const glideDuration=180;
export function gestureVelocity(){
  const samples:Sample[]=[];
  let lastMotion=-Infinity;
  return {
    clear(){samples.length=0;lastMotion=-Infinity;},
    push(x:number,y:number,at:number){
      if(![x,y,at].every(Number.isFinite))return;
      const last=samples.at(-1);
      if(last&&at<last.at)return;
      if(last&&at-last.at>80){samples.length=0;lastMotion=-Infinity;}
      if(last&&(x!==last.x||y!==last.y))lastMotion=at;
      if(samples.at(-1)?.at===at)samples.pop();
      samples.push({x,y,at});
      while(samples.length>12||samples[0].at<at-80)samples.shift();
    },
    release(now:number){
      const first=samples[0],last=samples.at(-1);
      if(!first||!last)return null;
      return {dx:last.x-first.x,dy:last.y-first.y,dt:last.at-first.at,age:now-lastMotion};
    },
  };
}
export type MotionGlide=Readonly<{start:number;dx:number;dy:number;size:number}>;
export function motionGlide(dx:number,dy:number,dt:number,age:number,size:number,start:number):MotionGlide|null{
  if(![dx,dy,dt,age,size,start].every(Number.isFinite)||dt<4||dt>80||age<0||age>80||size<=0)return null;
  const vx=dx/dt,vy=dy/dt,speed=Math.hypot(vx,vy);
  if(speed<.08)return null;
  const limit=Math.min(1,1.4/speed);
  return {start,dx:vx*limit*glideDuration/3,dy:vy*limit*glideDuration/3,size};
}
export function motionFrame(glide:MotionGlide,now:number){
  const p=Math.max(0,Math.min(1,Number.isFinite(now)?(now-glide.start)/glideDuration:0)),t=1-(1-p)**3;
  return {dx:glide.dx*t,dy:glide.dy*t,active:p<1};
}
export function pointerDistance(a:{x:number;y:number},b:{x:number;y:number}){return Math.hypot(a.x-b.x,a.y-b.y);}
export function wheelFactor(delta:number,mode:number,height:number){
  const pixels=delta*(mode===1?16:mode===2?height:1);
  return Number.isFinite(pixels)?Math.exp(-Math.max(-250,Math.min(250,pixels))*.002):1;
}

/** 只识别真实方向键，避免原型属性名被当成位移。 */
export function arrowDelta(key:string):[number,number]|undefined{
  switch(key){
    case 'ArrowLeft':return [-1,0];
    case 'ArrowRight':return [1,0];
    case 'ArrowUp':return [0,-1];
    case 'ArrowDown':return [0,1];
  }
}
