import test from 'node:test';
import assert from 'node:assert/strict';
import {layoutDifferences,measureChapterLayout} from './chapter-layout.mjs';

test('布局契约拒绝缺失区域与无效几何，不将异常值当作零偏差',()=>{
  assert.throws(()=>layoutDifferences({logo:[1,2,3,4]},{}),/区域不一致/);
  assert.throws(()=>layoutDifferences({logo:[1,2,3,4]},{logo:[1,2,3]}),/无效布局坐标/);
  assert.throws(()=>layoutDifferences({logo:[1,2,3,4]},{logo:[1,NaN,3,4]}),/无效布局坐标/);
  assert.throws(()=>layoutDifferences({logo:[1,Infinity,3,4]},{logo:[1,2,3,4]}),/无效布局坐标/);
  assert.throws(()=>measureChapterLayout({getAttribute:()=>null}),/未知尺度布局/);
  assert.throws(()=>measureChapterLayout({getAttribute:()=>'macrocosm',querySelector:()=>null}),/缺少布局区域/);
});

test('布局契约保留 1 CSS px 容差与完整偏移方向',()=>{
  const reference={logo:[1,2,3,4],body:[1,2,3]};
  assert.deepEqual(layoutDifferences(reference,{logo:[2,1,3,4],body:[1,2,3]}),[]);
  assert.deepEqual(layoutDifferences(reference,{logo:[1,4,3,5.5],body:[1,2,5]}),[
    {selector:'logo',axis:'y',delta:2},
    {selector:'logo',axis:'height',delta:1.5},
    {selector:'body',axis:'width',delta:2},
  ]);
});
