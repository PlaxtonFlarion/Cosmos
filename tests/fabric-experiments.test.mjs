import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fabricExperimentDomains,fabricExperiments,fabricCases} from '../src/engine/fabric-experiments.ts';
import {fabricPublications,publishedDomain} from '../src/content/knowledge-publications.ts';
import {knowledgeNavigation} from '../src/content/knowledge-navigation.ts';

test('Fabric 七领域二十五章与全部模型双向一一对应',()=>{
 const domains=knowledgeNavigation('fabric');
 assert.deepEqual(Object.keys(fabricExperimentDomains),domains.map(d=>d.id));
 const all=[];
 for(const domain of domains){
  const models=fabricExperimentDomains[domain.id];
  assert.deepEqual(Object.keys(models),domain.chapters.map(c=>c.id));
  for(const chapter of domain.chapters){
   const cases=fabricCases(chapter.id);
   assert.equal(publishedDomain('fabric',chapter.id),domain.id);
   assert.equal(cases,models[chapter.id]);
   assert.equal(cases,fabricExperiments[chapter.id]);
   all.push(chapter.id);
  }
 }
 assert.equal(new Set(all).size,25);
 assert.deepEqual(Object.keys(fabricExperiments),all);
 assert.deepEqual(all,fabricPublications.map(c=>c.id));
 assert.equal(fabricCases('missing'),undefined);
 assert.equal(fabricCases('constructor'),undefined);
});

test('全部九十一个实验拥有独立条件身份和三项完整证据',()=>{
 const caseCounts=[13,10,11,10,10,18,19];
 let total=0;
 for(const [i,domain] of Object.values(fabricExperimentDomains).entries()){
  let count=0;
  for(const cases of Object.values(domain)){
   assert.ok(cases.length>=2);
   assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);
   assert.equal(new Set(cases.map(c=>c.choice)).size,cases.length);
   for(const c of cases){
    assert.match(c.id,/^[a-z][a-z0-9-]*$/);
    assert.ok(c.choice.trim()&&c.result.trim()&&c.note.trim());
    assert.equal(c.labels.length,3);
    assert.equal(c.values.length,3);
    assert.equal(new Set(c.labels).size,3);
    for(const value of [...c.labels,...c.values])assert.ok(typeof value==='string'&&value.trim());
   }
   count+=cases.length;
  }
  assert.equal(count,caseCounts[i]);
  total+=count;
 }
 assert.equal(total,91);
});
