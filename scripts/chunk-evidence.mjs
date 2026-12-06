import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

/** 只记录 Rollup 实际输出的模块归属与渲染长度，不将模块长度误称为 Gzip 贡献。 */
export function describeChunks(bundle,root=process.cwd()){
  const clean=id=>id.replaceAll('\\','/').replaceAll(root.replaceAll('\\','/')+'/','');
  return Object.values(bundle).filter(item=>item.type==='chunk'&&item.fileName.endsWith('.js')).map(chunk=>({
    file:chunk.fileName,
    sha256:createHash('sha256').update(chunk.code).digest('hex'),
    imports:[...chunk.imports],dynamicImports:[...chunk.dynamicImports],
    modules:Object.entries(chunk.modules).map(([id,info])=>({id:clean(id),rendered:info.renderedLength,original:info.originalLength})).sort((a,b)=>b.rendered-a.rendered||a.id.localeCompare(b.id)),
  })).sort((a,b)=>a.file.localeCompare(b.file));
}

/** 默认不产生额外文件；CI 的报告保存在 dist 之外，按输出块哈希区别构建阶段。 */
export function chunkEvidence(){
  return {
    name:'cosmos-chunk-evidence',apply:'build',enforce:'post',
    writeBundle(_options,bundle){
      const dir=process.env.COSMOS_CHUNK_REPORT_DIR;
      if(!dir)return;
      const chunks=describeChunks(bundle);
      if(!chunks.length)return;
      const fingerprint=createHash('sha256').update(JSON.stringify(chunks.map(c=>[c.file,c.sha256]))).digest('hex').slice(0,16);
      mkdirSync(dir,{recursive:true});
      writeFileSync(resolve(dir,'chunks-'+fingerprint+'.json'),JSON.stringify({chunks},null,2)+'\n');
    }
  };
}
