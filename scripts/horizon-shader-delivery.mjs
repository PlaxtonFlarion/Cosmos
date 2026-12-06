/** 构建期仅处理 Horizon 的字面量 Shader；不将源码注释交付至浏览器，不改变 GLSL 指令。 */
export function compactHorizonShader(source){
  const pattern=/(\bexport const horizonFragmentShader\s*=\s*`)([^`]*)(`;)/g;
  const matches=[...source.matchAll(pattern)];
  if(matches.length!==1||matches[0][2].includes('${')||matches[0][2].includes('\\')){
    throw new Error('Horizon Shader 模板边界变化，需重新审查构建期压缩。');
  }
  // 仅去除完整注释行与行首尾空白；保留每个非注释行及换行边界，不重写 GLSL 表达式。
  return source.replace(pattern,(_,head,body,tail)=>head+body.split(/\r?\n/).map(line=>line.trim().startsWith('//')?'':line.trim()).filter(Boolean).join('\n')+'\n'+tail);
}

export function horizonShaderDelivery(){
  return {
    name:'cosmos-horizon-shader-delivery',
    apply:'build',
    enforce:'pre',
    transform(source,id){
      if(!id.replace(/\\/g,'/').endsWith('/src/engine/shaders/horizon.ts'))return null;
      return {code:compactHorizonShader(source),map:null};
    },
  };
}
