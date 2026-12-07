import {test,expect} from '@playwright/test';
import {knowledgeNavigation} from '../../src/content/knowledge-navigation.ts';
import {fabricCases} from '../../src/engine/fabric-experiments.ts';

for(const domain of knowledgeNavigation('fabric')){
 test('Fabric 选择光轨有限且不改写证据 '+domain.id,async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(domain.href);
  for(const chapter of domain.chapters){
   const cases=fabricCases(chapter.id),lab=page.locator('[data-fabric-lab="'+chapter.id+'"]'),radios=lab.getByRole('radio');
   let reference;
   for(const trial of [...cases,cases[0]]){
    await lab.getByRole('radio',{name:trial.choice,exact:true}).check();
    const panel=lab.locator('[data-fabric-case="'+trial.id+'"]');
    const evidence=await panel.evaluate(el=>{
     const svg=el.querySelector('svg'),stage=el.closest('[data-fabric-lab]'),rect=svg.getBoundingClientRect(),b=stage.getBoundingClientRect();
     const signals=[...svg.querySelectorAll('[data-fabric-signal]')].map(n=>{
      const s=getComputedStyle(n),p=n.getBBox();
      return {name:s.animationName,duration:parseFloat(s.animationDuration),iterations:s.animationIterationCount,hidden:n.getAttribute('aria-hidden'),pointer:s.pointerEvents,inside:p.x>=0&&p.y>=0&&p.x+p.width<=360&&p.y+p.height<=252};
     });
     const hidden=[...stage.querySelectorAll('[data-fabric-case]')].filter(n=>n!==el).every(n=>getComputedStyle(n).visibility==='hidden'&&n.getAnimations({subtree:true}).length===0);
     const other=[...svg.querySelectorAll('*:not([data-fabric-signal])')].every(n=>getComputedStyle(n).animationName==='none');
     const anchors=[...el.querySelectorAll('[data-tutorial-evidence], [data-tutorial-evidence]>p, [data-evidence-metrics], [data-evidence-metrics]>div')].flatMap(node=>{const r=node.getBoundingClientRect();return [r.left-b.left,r.top-b.top,r.width,r.height]});
     return {signals,hidden,other,rect:[rect.left-b.left,rect.top-b.top,rect.width,rect.height,b.height,...anchors],subgrid:getComputedStyle(el).gridTemplateRows,group:el.getAttribute('role')};
    });
    expect(evidence.signals.length).toBeGreaterThan(0);
    for(const s of evidence.signals){
     expect(s.name).toBe('engineering-flow');expect(s.duration).toBe(.24);expect(s.iterations).toBe('1');
     expect(s.hidden).toBe('true');expect(s.pointer).toBe('none');expect(s.inside).toBe(true);
    }
    expect(evidence.hidden&&evidence.other).toBe(true);
    expect(evidence.subgrid).toMatch(/^subgrid/);
    expect(evidence.group).toBe('group');
    reference??=evidence.rect;
    expect(Math.max(...reference.map((v,i)=>Math.abs(v-evidence.rect[i])))).toBeLessThanOrEqual(1);
    await expect(panel.locator('[data-fabric-value]')).toHaveText([...trial.values]);
   }
   await expect(radios.first()).toBeChecked();
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  const reduced=await page.locator('[data-fabric-signal]').evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).animationName==='none'&&n.getAnimations().length===0));
  expect(reduced).toBe(true);
 });
}
