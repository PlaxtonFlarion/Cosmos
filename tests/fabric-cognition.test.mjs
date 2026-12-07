import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalize,candidateScores,pairScores,fabricCognition} from '../src/engine/fabric-cognition.ts';
test('稳定化编码保持行身份，零向量仍为零',()=>{
 assert.deepEqual(normalize([0,0]),[0,0]);
 assert.ok(Math.abs(Math.hypot(...normalize([3,4]))-1)<1e-8);
 assert.ok(Math.hypot(...normalize([3,4]))<1);
 assert.deepEqual(normalize([1e-8,0]),[.5,0]);
 assert.equal(fabricCognition.embedding.find(c=>c.id==='tiny').rows[1].score,.5);
 assert.deepEqual(fabricCognition.embedding.map(c=>c.values),[['1','2','0'],['2','2','0'],['3','2','1'],['2','2','0']]);
});
test('候选评分只截取实际候选，关闭评分与空集合不可混淆',()=>{
 const input=[{id:'A',vector:[3,0]},{id:'B',vector:[3,4]},{id:'C',vector:[0,2]},{id:'D',vector:[-1,0]}];
 for(const k of [1,2,4,10]){
  const r=candidateScores([1,0],input,k);
  assert.deepEqual(r.scores.map(c=>c.id),input.map(c=>c.id));
  assert.deepEqual(r.top.map(c=>c.id),['A','B','C','D'].slice(0,k));
 }
 assert.deepEqual(candidateScores([1,0],input,2,false),{scores:[],top:[]});
 assert.throws(()=>candidateScores([1,0],input,0),RangeError);
 assert.throws(()=>candidateScores([1,0],input,51),RangeError);
 assert.equal(input.length,4);
});
test('交叉编码响应与调用方排名独立，同分保留输入顺序',()=>{
 const original=pairScores(['A','B','C'],[.2,1.4,-.3]);
 const reordered=pairScores(['C','A','B'],[-.3,.2,1.4]);
 assert.deepEqual(original.ranking,reordered.ranking);
 assert.deepEqual(reordered.response.map(r=>r.id),['C','A','B']);
 assert.deepEqual(pairScores(['B','A'],[1.4,1.4]).ranking.map(r=>r.id),['B','A']);
 assert.throws(()=>pairScores(['A','B'],[1]));
 assert.throws(()=>pairScores(['A','A'],[1,2]));
 assert.equal(Object.values(fabricCognition).flat().length,11);
});
