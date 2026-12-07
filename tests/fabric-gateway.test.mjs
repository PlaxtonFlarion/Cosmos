import {test} from 'node:test';
import assert from 'node:assert/strict';
import {routes,tensorContract,rerankContract,predictionContract,rateDecision,admissionDecision,fabricGateway} from '../src/engine/fabric-gateway.ts';
test('静态路由与响应契约独立',()=>{
 assert.deepEqual(routes.map(r=>[r.id,r.unit,r.response]),[['tensor','Embedding','JSON'],['rerank','CrossENC','JSON'],['yolo','Yolo','JSON'],['predict','InferenceColor','SSE'],['predict-gray','InferenceFaint','SSE']]);
 for(const query of [false,true])for(const candidates of [false,true]){
  assert.equal(tensorContract(query,candidates),query||candidates);
  assert.equal(rerankContract(query,candidates),query&&candidates);
 }
 for(let channel=0;channel<=4;channel++)assert.equal(predictionContract(channel),channel===1||channel===3);
});
test('独立请求准入条件、等待相等边界与拒绝',()=>{
 assert.equal(rateDecision(true,2,0),'allow');
 assert.equal(rateDecision(false,2,.5),'wait');
 assert.equal(rateDecision(false,2,.25),'reject');
 assert.throws(()=>rateDecision(false,0,1),RangeError);
 for(const auth of [false,true])for(const rate of ['allow','wait','reject']){
  assert.equal(admissionDecision(auth,rate),!auth?'reject-auth':rate==='reject'?'reject-rate':rate);
 }
 assert.equal(Object.values(fabricGateway).flat().length,13);
});
