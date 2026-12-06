import {test} from 'node:test';
import assert from 'node:assert/strict';
import {routeEvidence} from '../scripts/route-evidence.mjs';

const assets=['index.html','a/index.html','_astro/e.js','_astro/s.js','_astro/g.js','_astro/r.js','_astro/a.css','knowledge-phase.js'].map((name,i)=>({name,gzip:(i+1)*10}));
const chunks=[
  {file:'_astro/e.js',imports:['_astro/s.js'],dynamicImports:['_astro/r.js']},
  {file:'_astro/s.js',imports:['_astro/e.js'],dynamicImports:[]},
  {file:'_astro/r.js',imports:['_astro/s.js','_astro/g.js'],dynamicImports:[]},
  {file:'_astro/g.js',imports:[],dynamicImports:[]},
];
test('页面静态与按需闭包分离，重复引用和循环依赖只计一次，普通导航不计资源',()=>{
  const [home,article]=routeEvidence([
    {route:'/',name:'index.html',html:'<script type="module" src="/_astro/e.js"></script><link rel="modulepreload" href="/_astro/s.js"><link rel="stylesheet" href="/_astro/a.css"><link rel="preload" as="image" href="/hero.svg"><a href="/a/">阅读</a>'},
    {route:'/a/',name:'a/index.html',html:"<script src='../knowledge-phase.js'></script><script type=module>let a=1</script><script type='application/json'>{}</script><link rel=stylesheet href=../_astro/a.css>"},
  ],assets,chunks,['_astro/r.js','_astro/g.js']);
  assert.deepEqual(home.eager,['_astro/a.css','_astro/e.js','_astro/s.js']);
  assert.deepEqual(home.lazy,['_astro/g.js','_astro/r.js']);
  assert.deepEqual(home.eagerGzip,{nonRendererJs:70,rendererJs:0,css:70});
  assert.deepEqual(home.additionalPotentialGzip,{nonRendererJs:0,rendererJs:110,css:0});
  assert.equal(home.initialDocumentAndAssetsGzip,150);
  assert.deepEqual(home.unresolved,[]);
  assert.deepEqual(article.eager,['_astro/a.css','knowledge-phase.js']);
  assert.equal(article.inlineScripts,1);
  assert.equal(article.initialDocumentAndAssetsGzip,170);
});
test('直接或传递静态加载 GPU 可见，外部与缺失依赖不伪装为零成本',()=>{
  const [page]=routeEvidence([{route:'/',name:'index.html',html:'<script src="/_astro/r.js"></script><script src="https://example.invalid/a.js"></script><link rel="modulepreload" href="/_astro/missing.js">'}],assets,chunks,['_astro/r.js','_astro/g.js']);
  assert.equal(page.eagerGzip.rendererJs,110);
  assert.deepEqual(page.external,['https://example.invalid/a.js']);
  assert.deepEqual(page.unresolved,['_astro/missing.js']);
  assert.deepEqual(page.lazy,[]);
});
