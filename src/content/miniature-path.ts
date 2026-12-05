/** 只在构建端改写 M/L 直线段；保持原十分之一坐标精度，弧线及其余命令原样保留。 */
export function compactMiniaturePath(path:string){
  return path.replace(/M(-?\d+(?:\.\d+)? -?\d+(?:\.\d+)?)(?:L-?\d+(?:\.\d+)? -?\d+(?:\.\d+)?)+/g,part=>{
    const points=part.slice(1).split('L').map(pair=>pair.split(' ').map(value=>Math.round(Number(value)*10)));
    let [x,y]=points[0];
    const start=`M${x/10} ${y/10}l`;
    return start+points.slice(1).map(([u,v])=>{const delta=`${(u-x)/10} ${(v-y)/10}`;x=u;y=v;return delta;}).join(' ');
  });
}
