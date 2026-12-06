/** 页面级冷启动静态引用与 Rollup 依赖闭包；不模拟实际网络请求。 */
const origin='https://cosmos.invalid';
const js=name=>/\.(?:js|mjs)$/.test(name);
const css=name=>name.endsWith('.css');
const attr=(tag,key)=>tag.match(new RegExp('(?:^|\\s)'+key+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'))?.slice(1).find(v=>v!==undefined);
const sorted=set=>[...set].sort();

export function routeEvidence(pages,assets,chunks,rendererNames){
  const sizes=new Map(assets.map(a=>[a.name,a]));
  const graph=new Map(chunks.map(c=>[c.file,c]));
  const renderer=new Set(rendererNames);
  const sum=names=>[...names].reduce((n,name)=>n+sizes.get(name).gzip,0);
  return pages.map(({route,name,html})=>{
    if(!sizes.has(name))throw Error('缺失页面产物 '+name);
    const initial=new Set(),external=new Set(),unresolved=new Set();
    let inlineScripts=0;
    const add=(url,source)=>{
      const target=new URL(url,source);
      if(target.origin!==origin){external.add(target.href);return;}
      const path=decodeURIComponent(target.pathname.slice(1));
      if(!sizes.has(path)){unresolved.add(path);return;}
      if(js(path)||css(path))initial.add(path);
    };
    for(const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/gi)){
      if(/^<script\b/i.test(tag)){
        const src=attr(tag,'src');
        if(src)add(src,new URL(route,origin));
        else if(!attr(tag,'type')||['module','text/javascript','application/javascript'].includes(attr(tag,'type')))inlineScripts++;
      }else{
        const rel=(attr(tag,'rel')||'').toLowerCase().split(/\s+/),as=attr(tag,'as');
        const href=attr(tag,'href');
        if(href&&(rel.includes('stylesheet')||rel.includes('modulepreload')||rel.includes('preload')&&['script','style'].includes(as)))add(href,new URL(route,origin));
      }
    }
    // 静态闭包和包含动态边的潜在闭包分别遍历；每个文件在各闭包只计一次。
    const closure=dynamic=>{
      const seen=new Set(initial),stack=[...initial];
      while(stack.length){
        const file=stack.pop(),chunk=graph.get(file);
        if(!chunk){if(js(file)&&file.startsWith('_astro/'))unresolved.add(file);continue;}
        for(const dep of [...chunk.imports,...(dynamic?chunk.dynamicImports:[])]){
          if(!sizes.has(dep)){unresolved.add(dep);continue;}
          if(!seen.has(dep)){seen.add(dep);stack.push(dep);}
        }
      }
      return seen;
    };
    const eager=closure(false),potential=closure(true);
    const lazy=new Set([...potential].filter(file=>!eager.has(file)));
    const breakdown=set=>({
      nonRendererJs:sum([...set].filter(file=>js(file)&&!renderer.has(file))),
      rendererJs:sum([...set].filter(file=>renderer.has(file))),
      css:sum([...set].filter(css)),
    });
    return {route,htmlGzip:sizes.get(name).gzip,initial:sorted(initial),eager:sorted(eager),lazy:sorted(lazy),
      eagerGzip:breakdown(eager),additionalPotentialGzip:breakdown(lazy),initialDocumentAndAssetsGzip:sizes.get(name).gzip+sum(eager),
      inlineScripts,external:sorted(external),unresolved:sorted(unresolved)};
  });
}
