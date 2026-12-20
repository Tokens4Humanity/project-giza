"""50 isolated contexts using one local MLX model; no network calls or tools."""
import os,json,hashlib,time
from pathlib import Path
os.environ['HF_HUB_OFFLINE']='1'
os.environ['TRANSFORMERS_OFFLINE']='1'
ROOT=Path(__file__).resolve().parents[1];WORK=ROOT/'.local/sprint';MODEL=WORK/'qwen'
MODEL_SHA='2a73c6c248601ab904e035548abd8e6abb65ea27dcb5f342fb0a8910eb44173f'
BRIEFS='''Design from first principles. Ignore famous theories.
Think like a shipwright who must build on dry land.
Think like a quarry manager minimizing total cuts and moves.
Think like a harbormaster managing tidal deliveries.
Think like a traffic engineer avoiding queues.
Think like a master of temporary timber works with very little timber.
Think like a mathematician exploiting the change in volume by height.
Think like a surveyor who needs four visible corners.
Think like a potter using ceramic, mud, and water.
Think like a labor organizer managing staggered shifts.
Make the structure under construction double as the transport system.
Design so moving one load helps move another. Pay for resetting.
Use the desert itself as an active part of construction.
Think like a weaver: tensile structures, friction, knots and networks.
Exploit bedrock without assuming the volume away.
Design a system based on mass parallelism, not speed.
Design an intermittent process that stores then releases energy.
Think like a stone mason exploiting offcuts.
Solve the uppermost 15 m first, then work backward.
Find a way to turn construction waste into transport capacity.
Minimize movement at the moment the stone changes height.
Think like a naval architect exploiting flotation without free water head.
Design for zero traffic crossing the main haul corridor.
Explore self-similar nested structures.
Exploit repetition and a chain of short transfers.
Find a useful function for the unfinished faces.
Solve the problem with sliding contacts but no wheels or sheaves.
Prefer rolling or rocking motion over sliding.
Design with artificial embankments and reuse their material.
Think like a rigger delivering rare heavy roof beams.
Use a low-tech elevator concept. Include the return trip.
Explore deliberately different transport systems at different heights.
Build outward from a central spine while preserving chamber clearances.
Exploit replenishable ballast without free potential energy.
Give hundreds of teams independent work fronts.
Use water as a tool rather than a source of energy.
Explore repositionable support frames and localized leverage.
Question whether the final casing should be placed first or last.
Think like a logistics planner scheduling seasonal flood and dry work.
Optimize the interface between quarry, road and placement.
Explore a route which is permanently buried, but give the last crew an exit.
Invent a solution minimizing temporary works at all costs.
Invent a solution that trades a huge initial investment for rapid repetition.
Imagine no historical explanations have ever been published. Surprise us.
Solve the 5-year challenge, even if it fails on capacity.
Find a conservative solution under a 20-year target.
Make a plan which still works if the road friction doubles.
Exploit continuous motion with slow moving components.
Use multiple scales: one system for foundation, one for core, one for summit.
Design a radical alternative and identify its strongest falsifier.'''.splitlines()
assert len(BRIEFS)==50
PROMPT='''You are an independent ancient construction engineer. Invent ONE distinctive way to build ALL of Khufu's pyramid, not just the first blocks. 230.3 m square, 146.6 m high, 2,300,000 placements averaging 2500 kg. 20,000 workers total, 300 ten-hour days/year. 500 m ground supply. Human effort, wood, rope, earth, water, stone. No engines, magic, free energy or free infrastructure. Workers can rotate. Think BIG. No need for a year estimate. A separate scheduler will test your plan.
Design challenge: {brief}
First line ONLY eight plain values separated by | in this order:
short original title | ground-level simultaneous ascending lanes (1-64) | minutes BETWEEN consecutive departures on ONE lane (1-60, NOT transit time) | material path meters per vertical meter excluding ground supply (1-30) | effective sliding resistance coefficient (0.02-0.5) | temporary works equivalent cubic meters built and later removed (0-5000000) | number of stages per vertical 100m (1-1000) | average handling worker-hours per block at each stage (0.1-50)
Then in under 110 words explain how it works, from base to summit, including creation, return/reset, rare heavy beams, dismantling and a physical failure test. Be specific. No table, citations or markdown.'''
def main():
 from mlx_lm import load,batch_generate
 from mlx_lm.sample_utils import make_sampler
 import mlx.core as mx
 with (MODEL/'model.safetensors').open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==MODEL_SHA
 model,tok=load(str(MODEL));out=WORK/'runs';out.mkdir(exist_ok=True)
 for start in range(0,50,5):
  messages=[PROMPT.format(brief=b) for b in BRIEFS[start:start+5]]
  inputs=[tok.apply_chat_template([{'role':'user','content':m}],tokenize=True,add_generation_prompt=True) for m in messages]
  mx.random.seed(1100+start);t=time.time()
  batch=batch_generate(model,tok,inputs,max_tokens=275,sampler=make_sampler(temp=.83,top_p=.93),prefill_batch_size=5,completion_batch_size=5)
  for i,text in enumerate(batch.texts,start+1):
   row=dict(id=i,brief=BRIEFS[i-1],text=text,seed=1100+start,model='mlx-community/Qwen3-4B-Instruct-2507-4bit',revision='50d427756c6b1b2fe0c0a10f67fbda1fc8e82c1b')
   (out/f'{i:02}.json').write_text(json.dumps(row,ensure_ascii=False,indent=2))
  print('completed',start+5,'batch seconds',round(time.time()-t,1),flush=True)
if __name__=='__main__':main()
