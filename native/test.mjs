import assert from 'node:assert/strict';
import {session} from './engine.mjs';
for(const team of ['H','F']){
 const s=await session({team,trials:3});let f=s.frame(),fills=0;const log=[];
 while(!f.done&&f.time<10000){log.push(JSON.stringify(f));f=s.advance(240);fills+=f.events.filter(e=>e.jar?.[2]==='fill').length;
  if(team==='F')assert(Math.abs(f.water.slice(0,4).reduce((a,b)=>a+b)-4000)<.01)}
 assert(f.done);if(team==='F'){assert.equal(fills,358);assert.equal(f.phase,'At target · guided')}else assert.equal(f.trial,3);
 assert.deepEqual(log.map(l=>JSON.parse(l).time),log.map((_,i)=>2*i));console.log(team,log.length,f.phase,f.water);s.close();
}

const controlled=await session({team:'F'});controlled.issue({op:'dispatch',policy:'far'});assert.equal(controlled.observe().water.policy,'far');assert.throws(()=>controlled.issue({op:'teleport'}));controlled.close();
const trial=await session({team:'H'});trial.advance(12);assert.throws(()=>trial.issue({op:'part'}));trial.issue({op:'release'});assert.deepEqual(trial.observe().queue,[]);trial.close();
