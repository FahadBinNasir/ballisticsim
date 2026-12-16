import assert from 'node:assert/strict'
import {simulate,solve} from './src/physics.ts'
const c={speed:31,angle:35,height:1.5,mass:156,diameter:72,wind:0,cd:.45,dt:.05}
assert.ok(Math.abs(simulate(c).range-65.33926231)<1e-6)
assert.ok(Math.abs(simulate({...c,cd:0}).range-94.17950124)<.005)
for(const wind of [-5,0,5])for(const target of [15,40,65]){
 const v=solve({...c,wind},target)
 assert.ok(v && Math.abs(simulate({...c,wind,speed:v}).range-target)<.00001)
}
assert.equal(solve(c,9999),null)
