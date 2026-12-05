/** 雕塑、建筑、天幕和碎片共用解析光学；不使用屏幕拷贝或折射纹理。 */
export const radianceGLSL = `
uniform vec4 uRadiance;
uniform float uDetail;
// Schlick 角度反射，法线与视线在同一观察坐标系。
float radianceFresnel(float cosine,float f0){
  return f0+(1.0-f0)*pow(1.0-clamp(cosine,0.0,1.0),5.0);
}
// 三通道相移近似光谱分离，平均权重恒为 1，不额外增加总光量。
vec3 radianceSpectrum(float cosine,float strength){
  // 最低档跳过附加光谱分离计算；基本反射、材质、轮廓和叙事不变。
  if(uDetail<.5)return vec3(1.0);
  vec3 bands=1.0+cos(vec3(0.0,2.0943951,4.1887902)+cosine*8.0);
  return mix(vec3(1.0),bands,clamp(strength*uRadiance.y*uDetail,0.0,1.0));
}
// 共享色度保留高亮肩部：以峰值统一压缩，避免 RGB 分别截断导致偏白。
vec3 radianceTone(vec3 color,float knee){
  vec3 c=max(color,vec3(0.0))*uRadiance.w;
  return c/(knee+max(c.r,max(c.g,c.b)));
}
`;
