/** WebGL normalized SHORT 的对称编码；不使用 -32768，避免解码边界不对称。 */
export const offsetRange=.5;
export function packSigned(values:ArrayLike<number>,range=1){
  if(!Number.isFinite(range)||range<=0)throw new Error('无效顶点编码范围');
  const packed=new Int16Array(values.length);
  for(let i=0;i<values.length;i++){
    const v=values[i];
    if(!Number.isFinite(v)||Math.abs(v)>range+1e-6)throw new Error('顶点属性超出编码范围');
    packed[i]=Math.round(Math.max(-1,Math.min(1,v/range))*32767);
  }
  return packed;
}
/** CPU 采样使用实际 GPU 解码值，避免粒子目标偏离量化后的曲面。 */
export function unpackSigned(values:Int16Array,range=1){
  return Float32Array.from(values,v=>v*range/32767);
}
