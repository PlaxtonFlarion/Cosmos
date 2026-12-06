import { stat, readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { routeEvidence } from './route-evidence.mjs';
import { siteRoutes as routes } from '../src/content/site-routes.ts';
import { budgets,budgetViolations } from './asset-budgets.mjs';

const root = resolve('dist');
const origin = 'https://cosmos.invalid';
const htmlCache = new Map();

async function readHtml(file) {
  if (!htmlCache.has(file)) htmlCache.set(file, await readFile(file, 'utf8'));
  return htmlCache.get(file);
}

async function requireFile(file) {
  if (!(await stat(file)).isFile()) throw new Error('目标不是静态文件：' + relative(root, file));
}

async function resolveTarget(url) {
  const pathname = decodeURIComponent(url.pathname);
  const file = resolve(root, '.' + pathname);
  if (file !== root && !file.startsWith(root + sep)) throw new Error('非法站内路径：' + pathname);
  if (pathname.endsWith('/')) {
    const index = resolve(file, 'index.html');
    await requireFile(index);
    return index;
  }
  // 支持无尾部斜杠的文档地址，静态资源仍按实际文件检查。
  try {
    const index = resolve(file, 'index.html');
    await requireFile(index);
    return index;
  } catch {
    await requireFile(file);
    return file;
  }
}

let linkCount = 0;
const pages=[];
for (const route of routes) {
  const sourceUrl = new URL(route, origin);
  const file = await resolveTarget(sourceUrl);
  const html = await readHtml(file);
  pages.push({route,name:relative(root,file).split(sep).join('/'),html});
  if (!html.includes('<title>') || !html.includes('id="main"')) {
    throw new Error('缺失页面基本结构：' + route);
  }
  // 静态脚本入口与导航链接同样必须指向实际构建文件。
  const references = [
    ...html.matchAll(/\bhref="([^"]*)"/g),
    ...html.matchAll(/<script\b[^>]*?\ssrc="([^"]+)"/gi),
  ];
  for (const [, href] of references) {
    const target = new URL(href, sourceUrl);
    if (target.origin !== origin) continue;
    try {
      const targetFile = await resolveTarget(target);
      if (target.hash && targetFile.endsWith('.html')) {
        const anchor = decodeURIComponent(target.hash.slice(1));
        const targetHtml = await readHtml(targetFile);
        const ids = Array.from(targetHtml.matchAll(/\b(?:id|name)="([^"]+)"/g), match => match[1]);
        if (!ids.includes(anchor)) throw new Error('缺失锚点：' + anchor);
      }
      linkCount++;
    } catch (error) {
      throw new Error(route + ' → ' + href + '：' + error.message);
    }
  }
}
console.log('已校验 ' + routes.length + ' 个静态页面及 ' + linkCount + ' 个站内链接与脚本入口。');

// 按实际静态产物计算压缩体积，不依赖构建日志或固定哈希文件名。
async function collectAssets(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map(entry => {
    const file = resolve(dir, entry.name);
    return entry.isDirectory() ? collectAssets(file) : [file];
  }));
  return nested.flat();
}

const assets = [];
for (const file of await collectAssets(root)) {
  const name = relative(root, file).split(sep).join('/');
  if (!/\.(?:html|css|js|mjs)$/.test(name)) continue;
  const data = await readFile(file);
  assets.push({ name, raw: data.length, gzip: gzipSync(data).length });
}

const htmlAssets = assets.filter(asset => asset.name.endsWith('.html'));
const cssAssets = assets.filter(asset => asset.name.endsWith('.css'));
const jsAssets = assets.filter(asset => /\.(?:js|mjs)$/.test(asset.name));
// Horizon 与品牌雕塑共用明确命名的 Three.js 分块；其余未分类 JS 保守计入非渲染器预算。
const renderer = jsAssets.filter(asset => /^_astro\/(?:horizon|brand-renderer|cosmos-webgl)\.[^/]+\.js$/.test(asset.name));
const rendererNames = new Set(renderer.map(asset => asset.name));
const nonRenderer = jsAssets.filter(asset => !rendererNames.has(asset.name));
for (const name of ['horizon','brand-renderer','cosmos-webgl']) {
  if (renderer.filter(asset => asset.name.startsWith('_astro/' + name + '.')).length !== 1) throw new Error(name + ' 独立渲染分块缺失或重复，需审查打包边界。');
}

const sum = (items, field) => items.reduce((total, asset) => total + asset[field], 0);
const kib = bytes => (bytes / 1024).toFixed(2) + ' KiB';
for (const [label, items] of [['HTML', htmlAssets], ['CSS', cssAssets], ['非渲染器 JS', nonRenderer], ['共享 WebGL JS', renderer]]) {
  console.log(label + '：' + items.length + ' 个文件，原始 ' + kib(sum(items, 'raw')) + '，Gzip ' + kib(sum(items, 'gzip')));
}
const largest=htmlAssets.reduce((a,b)=>a.gzip>=b.gzip?a:b);
console.log('最大单页 HTML Gzip：' + kib(largest.gzip) + ' (' + largest.name + ')');

// 仅检查直接声明的静态加载入口；动态依赖的真实网络行为由浏览器专项测试覆盖。
for (const [file, html] of htmlCache) {
  const sourceUrl = new URL('/' + relative(root, file).split(sep).join('/'), origin);
  for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    if (!/^<script\b/i.test(tag) && !/\brel="(?:modulepreload|preload)"/i.test(tag)) continue;
    const source = tag.match(/\b(?:src|href)="([^"]+)"/i)?.[1];
    if (!source) continue;
    const target = new URL(source, sourceUrl);
    if (target.origin === origin && rendererNames.has(target.pathname.slice(1))) {
      throw new Error(relative(root, file) + ' 提前静态加载 WebGL 渲染模块');
    }
  }
}

const measurements = {
  nonRendererJs: sum(nonRenderer, 'gzip'),
  rendererJs: sum(renderer, 'gzip'),
  totalCss: sum(cssAssets, 'gzip'),
  maxPageHtml: Math.max(...htmlAssets.map(asset => asset.gzip)),
};
for(const [name,limit] of Object.entries(budgets))console.log(name+' 预算余量：'+(limit-measurements[name])+' B');
// 每轮输出真实文件贡献，避免仅凭源文件体积估算压缩收益；不改变门禁归类。
for(const [group,items] of [['nonRendererJs',nonRenderer],['rendererJs',renderer],['totalCss',cssAssets],['maxPageHtml',htmlAssets]]){
  const sorted=[...items].sort((a,b)=>b.gzip-a.gzip||a.name.localeCompare(b.name));
  for(const {name,raw,gzip} of sorted)console.log('ASSET '+JSON.stringify({group,name,raw,gzip}));
}
const violations = budgetViolations(measurements);
// 构建与浏览器阶段分离，报告即使超预算也能作为独立证据保存。
if(process.env.COSMOS_ASSET_REPORT){
  const output=resolve(process.env.COSMOS_ASSET_REPORT);
  await mkdir(resolve(output,'..'),{recursive:true});
  await writeFile(output,JSON.stringify({budgets,measurements,violations,assets:[...assets].sort((a,b)=>a.name.localeCompare(b.name))},null,2)+'\n');
  const directory=resolve(output,'..'),chunkFiles=(await readdir(directory)).filter(name=>/^chunks-[a-f0-9]+\.json$/.test(name));
  if(chunkFiles.length){
    const chunks=[];
    for(const name of chunkFiles){
      const data=JSON.parse(await readFile(resolve(directory,name),'utf8'));
      for(const chunk of data.chunks){
        if(!jsAssets.some(asset=>asset.name===chunk.file))continue;
        const actual=createHash('sha256').update(await readFile(resolve(root,chunk.file))).digest('hex');
        if(actual===chunk.sha256&&!chunks.some(c=>c.file===chunk.file))chunks.push(chunk);
      }
    }
    const evidence=routeEvidence(pages,assets,chunks,rendererNames);
    await writeFile(resolve(directory,'routes.json'),JSON.stringify({
      method:'静态 HTML 声明及同一构建 SHA256 匹配的 Rollup 静态/动态 JS 闭包，逐页独立去重 Gzip；不含图片、字体、外部资源、动态 CSS、缓存与真实网络请求。',
      routes:evidence
    },null,2)+'\n');
    for(const page of evidence)console.log('ROUTE '+JSON.stringify({route:page.route,html:page.htmlGzip,eager:page.eagerGzip,lazy:page.additionalPotentialGzip,total:page.initialDocumentAndAssetsGzip,unresolved:page.unresolved}));
    if(evidence.some(page=>page.unresolved.length))throw Error('页面依赖证据不完整，检查构建块哈希及依赖报告');
    if(evidence.some(page=>page.eagerGzip.rendererJs>0))throw Error('页面静态依赖闭包提前加载 WebGL');
  }
}
if (violations.length) throw new Error('静态产物预算超限：' + violations.join('；'));
console.log('四项静态产物 Gzip 预算与 共享 WebGL 独立分块检查通过。');
