"""Isolated revision round: only that session's own draft, no shared solutions."""
from panel import *
CHALLENGE='''Revise or replace your design. Be bold but physically coherent. Your first estimates are guesses, not facts. Identify one clever, distinctive construction principle rather than renaming a generic ramp. Do not break a granite beam into pieces. No iron or motors, no free lift or elevated water, no credit for pulleys without explaining the mechanism. The first 10 m experiments are not our goal: build to 146.6 m. Envision the whole site. A 2.5 tonne load at friction 0.2 on a 1 in 10 grade needs 37 pullers. Mind shrinking work fronts. Only claim base lanes you can actually feed. A material path ratio of 10 means ~10 m travelled per meter raised; for direct sleds use at most 20% grade (ratio >=5.1). You may instead use other methods. Pay for removal. Propose a testable high-level concept, not history.
Answer exactly 4 lines, NO introduction. Keep the first line in exactly the same eight-field pipe format as requested before; put real numbers, not ranges, no units in fields 2-8. Then:
INVENTION: 35 words on your distinctive mechanism and the source of force.
SEQUENCE: 45 words from quarry through the summit including heavy beams, returns and teardown.
KILL TEST: 20 words giving the strongest physical reason it might fail. No invented experiments.'''
def main():
 import mlx.core as mx
 from mlx_lm import load,batch_generate
 from mlx_lm.sample_utils import make_sampler
 with (MODEL/'model.safetensors').open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==MODEL_SHA
 model,tok=load(str(MODEL));out=WORK/'review';out.mkdir(exist_ok=True)
 for start in range(0,50,5):
  rows=[json.loads((WORK/'runs'/f'{i:02}.json').read_text()) for i in range(start+1,start+6)]
  inputs=[tok.apply_chat_template([{'role':'user','content':PROMPT.format(brief=r['brief'])},{'role':'assistant','content':r['text']},{'role':'user','content':CHALLENGE}],tokenize=True,add_generation_prompt=True) for r in rows]
  mx.random.seed(1200+start)
  b=batch_generate(model,tok,inputs,max_tokens=300,sampler=make_sampler(temp=.92,top_p=.96),prefill_batch_size=5,completion_batch_size=5)
  for row,text in zip(rows,b.texts):
   row.update(revisionText=text,revisionSeed=1200+start)
   (out/f"{row['id']:02}.json").write_text(json.dumps(row,ensure_ascii=False,indent=2))
  print('revised',start+5,flush=True)
if __name__=='__main__':main()
