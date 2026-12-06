import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {describeChunks} from '../scripts/chunk-evidence.mjs';
test('报告真实块、哈希、静态与动态依赖、模块渲染长度，不收集源代码或资源',()=>{
  const chunks=describeChunks({
    css:{type:'asset',fileName:'a.css',source:'secret'},
    entry:{type:'chunk',fileName:'_astro/entry.hash.js',code:'export {};',imports:['shared.js'],dynamicImports:['renderer.js'],modules:{'/project/src/a.ts':{renderedLength:12,originalLength:24},'/project/src/b.ts':{renderedLength:20,originalLength:30}}}
  },'/project');
  assert.deepEqual(chunks,[{file:'_astro/entry.hash.js',sha256:createHash('sha256').update('export {};').digest('hex'),imports:['shared.js'],dynamicImports:['renderer.js'],modules:[{id:'src/b.ts',rendered:20,original:30},{id:'src/a.ts',rendered:12,original:24}]}]);
});
