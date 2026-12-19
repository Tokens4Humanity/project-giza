import teams from '../competition/teams.json' with {type:'json'};
import A from '../teams/A/V002/proposal.json' with {type:'json'};
import B from '../teams/B/V002/proposal.json' with {type:'json'};
import C from '../teams/C/V002/proposal.json' with {type:'json'};
import D from '../teams/D/V002/proposal.json' with {type:'json'};
import E from '../teams/E/V002/proposal.json' with {type:'json'};
import F from '../teams/F/V002/proposal.json' with {type:'json'};
import G from '../teams/G/V002/proposal.json' with {type:'json'};
import H from '../teams/H/V002/proposal.json' with {type:'json'};
export const source={A,B,C,D,E,F,G,H};
export const names={blank:'Empty site',frame:'Build a frame',logs:'Roller bench',float:'Water lock',corner:'Exterior ramp',...Object.fromEntries(Object.entries(teams).map(([k,v])=>[k,k+' · '+v[0]])),I:'I · Timber crane'};
export const notes={blank:'Only terrain. Add materials or load an agent plan. No lifting system is supplied.',frame:'Live assembly: carry a loose timber over two freestanding posts. After the crew releases it, only gravity and contact keep it in place.',logs:'Independent test: pull the plank, not the stone. Watch the logs rotate and the cargo slip if its support runs out.',float:'Open a valve from a higher reservoir. Watch the loaded raft rise as the water levels equalize.',corner:'Ground-level test around the pyramid corner. Two perpendicular earthen inclines, one turning pad. Not a full ascent.',A:'Straight road · same 5% grade, one upper course.',B:'Two perpendicular grades with a turning pad. The sledge must steer on contact.',C:'Grade and 2 m wide passage tested in a mock corridor, not excavated inside the pyramid.',D:'Lever and crib · one loaded stroke. No automatic ratchet or reset.',E:'Dry 1:6 control. V002 explicitly withheld counterweight credit.',F:'Dry baseline using the recorded stage totals. Water is not credited to this run.',G:'Ramp to a lower ledge. The remaining vertical handoff is intentionally unresolved.',H:'Direct 1:8 control. No assumed efficiency multiplier.',I:'Ninth hypothesis only: posts, crossbeam, ties and a four-leg line. A lift alone is not placement.'};
export const part=(kind,id,p,d,yaw=0)=>({op:'part',kind,id,p,d,rot:[0,yaw,0]});
export function plan(k){let ops=[];const add=(...args)=>ops.push(part(...args)),pull=(id,x,z,speed=.65)=>ops.push({op:'pull',id,to:[x,0,z],speed}),load=(y,x=3,z=6)=>add('stone','load',[x,y+.46,z],[1.3,.9,1.1]);
 if(k==='blank')return [];
 if(k==='frame'){
  for(const [id,z] of [['east',4.55],['west',7.45]])add('wood',id,[5,1.02,z],[.52,2.04,.52]);
  add('wood','lintel',[2,.19,6],[.44,.36,3.55]);
  for(const to of [[2,2.65,6],[5,2.65,6],[5,2.25,6]])ops.push({op:'carry',id:'lintel',to,speed:.6});
 }else if(k==='logs'){
  for(let i=0;i<17;i++)add('roller','log'+i,[1.8+i*.52,.146,6],[.28,.28,1.95]);
  add('plank','deck',[3,.38,6],[3,.16,1.6]);load(.47);pull('deck',9,6,.52);
 }else if(k==='float'){
  add('water','pool',[6,.5,9],[5,1,5]);ops.at(-1).rim=3;add('water','supply',[6,1.8,3],[5,3.6,5]);add('wood','raft',[6,.75,9],[4,.8,3]);load(1.16,6,9);ops.push({op:'valve',a:'pool',b:'supply',area:.55});
 }else if(k==='corner'){
  add('ramp','slope1',[-64,-71.8,-42],[30,3,6],Math.PI/2);add('fill','bend',[-64,-71.8,-60],[6,3,6]);add('fill','bank',[-46,-71.8,-60],[30,3,6]);add('ramp','slope2',[-46,-68.8,-60],[30,3,6]);
  add('plank','sled',[-64,-73.21,-25],[1.95,.16,1.48]);load(-73.12,-64,-25);ops.push({op:'lash',a:'load',b:'sled',at:[-64,-73.13,-25]});pull('sled',-64,-60);pull('sled',-33,-60);

 }else if(k==='I'){
  for(const [id,z] of [['north',4.55],['south',7.45]])add('wood',id,[3,2,z],[.42,4,.42]);
  add('wood','beam',[3,4.22,6],[.5,.44,3.5]);load(.01);
  for(const [a,z] of [['north',4.55],['south',7.45]])ops.push({op:'lash',a,b:'beam',at:[3,4,z]});
  ops.push({op:'rope',path:[['beam',[0,-.22,-.55]],['load',[0,.45,-.28]],['beam',[0,-.22,0]],['load',[0,.45,.28]],['beam',[0,-.22,.55]]],rate:.36});
 }else if(k==='D'){
  add('wood','foot',[4,.17,6],[.32,.34,1.2]);add('plank','lever',[5.45,.45,6],[6,.2,1.1]);load(.56);ops.push({op:'press',id:'lever',at:[2.9,0,0],seconds:3});
 }else{
  const stage=source[k].stages.find(a=>a.kind==='slide'&&a.rise_m>0),grade=stage.rise_m/stage.run_m;
  if(k==='B'){
   add('ramp','first',[6,.1875,6],[3.75,.375,3.5]);add('fill','turn',[10,.1875,6],[4.25,.375,3.5]);add('fill','base',[10,.1875,9.625],[4,.375,3.75]);add('ramp','second',[10,.5625,9.625],[3.75,.375,4],-Math.PI/2);add('fill','road',[20,.375,13.5],[20,.75,4]);
  }else{
   const rise=k==='G'?.45:.75,run=rise/grade;add('ramp','grade',[30-run/2,rise/2,6],[run,rise,k==='C'?2:4]);
   if(k==='C'){for(const z of [4.8,7.2])add('fill','wall'+z,[28,1.5,z],[4,3,.4]);add('fill','roof',[28,3.15,6],[4,.3,2.8])}
  }
  add('plank','sled',[3,.086,6],[1.95,.16,1.48]);load(.18);ops.push({op:'lash',a:'load',b:'sled',at:[3,.17,6]});
  if(k==='B'){pull('sled',10,6);pull('sled',10,13.5);pull('sled',32,13.5);pull('sled',32,6)}else pull('sled',32,6);
 }
 return ops;
}
