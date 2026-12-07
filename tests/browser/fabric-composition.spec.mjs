import {test,expect} from '@playwright/test';
import {knowledgeNavigation} from '../../src/content/knowledge-navigation.ts';
import {fabricCases} from '../../src/engine/fabric-experiments.ts';
for(const domain of knowledgeNavigation('fabric')){
 test('Fabric 空间材质契约 '+domain.id,async({page})=>{
  await page.goto(domain.href);
  const models=domain.chapters.flatMap(c=>fabricCases(c.id).map(t=>({kind:c.id,id:t.id})));
  const records=await page.locator('[data-fabric-visual]').evaluateAll(nodes=>nodes.map(svg=>{
   const prefix='fabric-'+svg.dataset.fabricVisual+'-'+svg.closest('[data-fabric-case]').dataset.fabricCase;
   const ids=[...svg.querySelectorAll('[id]')].map(n=>n.id);
   const refs=[...svg.querySelectorAll('*')].flatMap(n=>[...n.attributes].flatMap(a=>[...a.value.matchAll(/url\(#([^)]*)\)/g)].map(m=>m[1])));
   const surface=svg.querySelector('[data-fabric-surface]');
   return {prefix,domain:svg.dataset.fabricComposition,view:svg.getAttribute('viewBox'),ids,refs,decorative:surface?.getAttribute('aria-hidden'),pointer:surface?.getAttribute('pointer-events'),forbidden:svg.querySelectorAll('script, foreignObject, image').length};
  }));
  expect(records.map(r=>r.prefix)).toEqual(models.map(m=>'fabric-'+m.kind+'-'+m.id));
  const allIds=records.flatMap(r=>r.ids);
  expect(new Set(allIds).size).toBe(allIds.length);
  for(const record of records){
   expect(record.domain).toBe(domain.id);
   expect(record.view).toBe('0 0 360 252');
   expect(record.decorative).toBe('true');
   expect(record.pointer).toBe('none');
   expect(record.forbidden).toBe(0);
   for(const name of ['field','active','idle','signal','facet','clip'])expect(record.ids).toContain(record.prefix+'-'+name);
   expect(record.refs.every(id=>record.ids.includes(id))).toBe(true);
   expect(record.refs).toContain(record.prefix+'-field');
  }
 });
}
