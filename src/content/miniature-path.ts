/** 构建端无损编码 M/L 直线段：SVG 隐式重复命令与负号分隔，不改变坐标精度或弧线。 */
export function compactMiniaturePath(path:string){
  return path.replace(/M(-?\d+(?:\.\d+)? -?\d+(?:\.\d+)?)(?:L-?\d+(?:\.\d+)? -?\d+(?:\.\d+)?)+/g,part=>{
    const points=part.slice(1).split('L').map(pair=>pair.split(' ').map(value=>Math.round(Number(value)*10)));
    const pack=(values:number[])=>values.map(n=>String(n/10).replace(/^(-?)0\./,'$1.')).join(' ').replace(/ -/g,'-');
    let [x,y]=points[0];
    const start='M'+pack([x,y]);
    const relative=points.slice(1).flatMap(([u,v])=>{const delta=[u-x,v-y];x=u;y=v;return delta;});
    const a=start+'l'+pack(relative),b=start+'L'+pack(points.slice(1).flat());
    return a.length<=b.length?a:b;
  });
}
