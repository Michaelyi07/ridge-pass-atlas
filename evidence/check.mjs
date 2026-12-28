import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const data=JSON.parse(read('results.json'));
const literal=read('../inputs/terrain.js').match(/^\/\/[^\n]*\nconst terrain=(\{[\s\S]*\});\s*$/);
assert(literal,'Expected a single data declaration');
const {matrix,camps,dx}=JSON.parse(literal[1]);
assert.equal(matrix.length,25);assert(matrix.every(r=>r.length===31));assert.equal(dx,10);
const z=camps.map(c=>matrix[c.y][c.x]);
assert.deepEqual(z,[3,5,8]);
for(const h of [0,3,4,5,6,8,9,30]){
 const cards=data['water_'+h];
 camps.forEach((c,i)=>{
  assert(cards[i].includes(c.name));
  const state=h===z[i]?'齐平':h>z[i]?'淹没':'露出';
  assert(cards[i].endsWith(state));
  assert(cards[i].includes('水深 '+Math.max(0,h-z[i])+' m'));
 });
}
const expected=camps.map(({x,y},i)=>({x,y,z:z[i],depth:Math.max(0,5-z[i]),
 state:z[i]===5?'齐平':z[i]<5?'淹没':'露出'}));
assert.deepEqual(data.level5,expected);assert.deepEqual(data.rotated.sites,expected);
assert.equal(data.wrong_equal_is_wet_pass,false);
assert.deepEqual(data.console_errors,[]);assert.deepEqual(data.non_local,[]);
assert.equal(data.close_labels.readback,'ABC');
assert.equal(data.close_labels.camera.pitch,20);
assert(Math.abs(data.close_labels.camera.yaw-39.9)<0.01);
assert(data.touch_drag.yaw!==-24);
assert(Math.abs(data.rotated.camera.yaw+24)>90);
assert(data.rotated.camera.zoom!==1);
for(const p of [data.pick0,data.pick1])assert.deepEqual(p,{x:6,y:5,z:matrix[5][6],depth:0,state:'露出'});
assert(data.depth_sample.n>0&&data.depth_sample.bad===0);
assert.notDeepEqual(data.level5.map(p=>p.state==='淹没'),[true,true,false]);
console.log('OK: 8 levels, 3 camps, 2 picks, occlusion sample, wrong answer rejected');
