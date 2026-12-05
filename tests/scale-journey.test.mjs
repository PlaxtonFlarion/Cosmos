import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readPhase,phaseToken,brandAct} from '../src/engine/brand-timeline.ts';
import {atlasHandoff,phaseHref} from '../src/engine/scale-journey.ts';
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

test('星图交接仅接受注册表锚点，保留原生路径、参数及零相位',()=>{
  const slugs=['appserver','memrix','framix','fabric','mind','aether'];
  for(let i=0;i<slugs.length;i++){
    const slug=slugs[i];
    assert.deepEqual(atlasHandoff(slugs,'#sector-'+slug,'660',slug),{index:i,phase:.66});
    assert.deepEqual(atlasHandoff(slugs,'#sector-'+slug,'0',slug),{index:i,phase:0});
    assert.deepEqual(atlasHandoff(slugs,'#sector-'+slug,'1001',slug),{index:i,phase:undefined});
    assert.equal(phaseHref('/?gallery='+slug+'#voyage-'+slug,.66),'/?gallery='+slug+'&phase=660#voyage-'+slug);
  }
  for(const hash of ['','#sector-unknown','#sector-appserver%20','#sector-APPserver','#atlas-map'])assert.equal(atlasHandoff(slugs,hash,'660','mind'),undefined);
  assert.deepEqual(atlasHandoff(slugs,'#sector-fabric','660','mind'),{index:3,phase:undefined});
  assert.deepEqual(atlasHandoff(slugs,'#sector-mind','660',null),{index:4,phase:undefined});
  assert.equal(phaseHref('/atlas/#sector-mind',undefined),'/atlas/#sector-mind');
  assert.equal(phaseHref('/atlas/#sector-mind',0),'/atlas/?phase=0&sector=mind#sector-mind');
  assert.equal(phaseHref('/microcosm/mind/?experiment=v1%3Amind%3Anormal%3A6&phase=0#mechanisms',.66),'/microcosm/mind/?experiment=v1%3Amind%3Anormal%3A6&phase=660#mechanisms');
});
