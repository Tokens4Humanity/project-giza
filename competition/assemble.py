"""Build a deterministic tournament report from sealed submissions, without any model calls."""
from .screen import K,grid,baseline
from .register import build,ROOT,ALL
import json,hashlib,math
from pathlib import Path
C=ROOT/'competition'
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
def read(p):return json.loads(p.read_text())
def run():
    meta=read(C/'receipts.json');audits=read(C/'audits.json'); roster=read(C/'teams.json');ev,ex=build()
    report=dict(benchmark=K,control=[baseline(m) for m in [.1,.2,.3]],teams=[],evidence=ev,experiments=ex,record=meta)
    for version in ('V001','V002'):
        batch=[x for x in meta if x['version']==version];assert len(batch)==16
        proposals=[x for x in batch if x['role']=='proposal'];reviews=[x for x in batch if x['role']=='review']
        assert max(x['ended'] for x in proposals)<=min(x['started'] for x in reviews)
        assert next(x['ended'] for x in proposals if x['team']=='H')<=min(x['started'] for x in proposals if x['team']!='H')
    hypotheses=[]
    for t in ALL:
        d=ROOT/'teams'/t;name,method,_=roster[t];title,question,first,second,required=audits[t]
        row=dict(id=t,name=name,method=method,title=title,question=question,required=required,versions=[])
        links=[e['id'] for e in ev if t in e['teams']];experiments=[e['id'] for e in ex if t in e['teams']]
        for ver,audit in [('V001',first),('V002',second)]:
            folder=d/ver; pair=[a for a in meta if a['team']==t and a['version']==ver];assert len(pair)==2 and pair[0]['model'].split('/')[0]!=pair[1]['model'].split('/')[0]
            for a in pair:assert hashlib.sha256((folder/(a['role']+'.json')).read_bytes()).hexdigest()==a['sha256']
            plan=read(folder/'proposal.json');review=read(folder/'review.json');assert len(plan['whole_build'])==4
            assert all(plan.get(key) for key in 'concept T001_plan geometry workforce materials energy_reset handoff teardown prediction falsifier uncertainty next_test'.split())
            assert all(review.get(key) for key in 'verdict objection calculation survives required_test missing_evidence'.split())
            results=grid(plan['stages']);write(folder/'screen.json',results)
            row['versions'].append(dict(version=ver,proposal=plan,review=review,audit=audit,results=results))
        hypotheses.append(dict(id='HYP-'+t,team=t,name=name,mechanism=method,versions=['V001','V002'],evidence=links,experiments=experiments,status='Open · no construction method validated',next_test=required))
        (d/'STATUS.md').write_text(f'# {name} · {method}\n\n{question}\n\n[Original](V001/proposal.json) · [Objection](V001/review.json) · [Revised](V002/proposal.json) · [Second review](V002/review.json) · [Calculated grid](V002/screen.json)\n\n## Decision history\n\n- V001: {first}\n- V002: {second}\n\n## Open test\n\n{required}\n\nRelated evidence (post-submission index, not independent endorsements): '+', '.join(links)+'\n\nRelevant work: '+', '.join(experiments)+'\n')
        report['teams'].append(row)
    # GC is an open experiment outside the blind rounds. Keep the sealed scores unchanged.
    hypotheses.append(read(ROOT/'teams'/'GC'/'hypothesis.json'))
    write(ROOT/'research'/'hypotheses.json',hypotheses);write(ROOT/'research'/'evidence.json',ev);write(C/'experiments.json',ex)
    (ROOT/'web'/'rounds.js').write_text('window.GizaRounds='+json.dumps(report,ensure_ascii=False,separators=(',',':'),allow_nan=False).replace('<','\\u003c')+';\n')
    print('Sealed and recomputed:',len(meta),'responses;',len(ev),'claims;',len(ex),'links;',sum(len(v['results']) for row in report['teams'] for v in row['versions']),'T002 cases')
if __name__=='__main__':run()
