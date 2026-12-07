import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {universes} from '../src/content/universes.ts';
import {horizonFragmentShader} from '../src/engine/shaders/horizon.ts';
const order=['memrix','framix','mind','aether','fabric','appserver'];
const identities={memrix:1,framix:0,mind:4,aether:5,fabric:3,appserver:2};
test('首页天幕六星域按阅读顺序，保留稳定光学身份及局部折射锚点',()=>{
 const calls=[...horizonFragmentShader.matchAll(/beacon\(uv,vec2\(([^)]+)\),vec3\(([^)]+)\),([\d.]+),aspect,(\d)\)/g)];
 assert.equal(calls.length,6);
 assert.deepEqual(universes.map(u=>u.slug),order);
 assert.deepEqual(calls.map(c=>Number(c[4])),order.map(k=>identities[k]));
 const positions=calls.map(c=>c[1].split(',').map(Number));
 assert.ok(positions.every(([x],i)=>i===0||x>positions[i-1][0]));
 const trace=[...horizonFragmentShader.matchAll(/[abc]=beaconPosition\(vec2\(([^)]+)\),([\d.]+)\);/g)];
 assert.deepEqual(trace.map(t=>[t[1],t[2]]),calls.map(c=>[c[1],c[3]]));
 const lens=horizonFragmentShader.match(/lensDelta=\(uv-beaconPosition\(vec2\(([^)]+)\),([\d.]+)\)\)/);
 assert.deepEqual(lens.slice(1),[calls[5][1],calls[5][3]]);
 const svg=readFileSync(new URL('../public/horizon.svg',import.meta.url),'utf8');
 const staticStars=[...svg.matchAll(/data-world="([^"]+)" fill="[^"]+"><circle cx="([^"]+)" cy="([^"]+)"/g)];
 assert.deepEqual(staticStars.map(s=>s[1]),order);
 for(const [i,s] of staticStars.entries()){assert.ok(Math.abs(Number(s[2])/1440-positions[i][0])<1e-9);assert.ok(Math.abs(1-Number(s[3])/900-positions[i][1])<1e-9);}
});
