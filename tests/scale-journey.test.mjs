import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readPhase,phaseToken,brandAct} from '../src/engine/brand-timeline.ts';
import {engineeringStops} from '../src/content/engineering-lessons.ts';
test('相位 URL 严格有界，千分值可逆，非法参数不接管默认画面',()=>{
  for(let i=0;i<=1000;i++)assert.equal(readPhase(phaseToken(i/1000)),i/1000);
  for(const raw of [null,'','NaN','Infinity','1e3','1001','-1','1.2',' 2','00000'])assert.equal(readPhase(raw),undefined);
  assert.equal(phaseToken(NaN),'0');assert.equal(phaseToken(2),'1000');
  for(const stops of Object.values(engineeringStops)){
    assert.equal(stops.length,4);assert.equal(stops[brandAct(0)],0);assert.equal(stops[brandAct(1)],12);
    assert.ok(stops.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=12&&(i===0||v>=stops[i-1])));
  }
});
