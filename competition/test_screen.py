import unittest,math,json,hashlib
from .screen import baseline,grid,screen,K
from .register import ROOT,ALL,build
class Tournament(unittest.TestCase):
 def test_known_controls(self):
  r=baseline();self.assertEqual((r['peak'],r['work_J']),(25,2452500));self.assertEqual(r['events'][0]['pull_N'],4905)
  self.assertEqual([baseline(mu)['peak'] for mu in [.1,.2,.3]],[13,25,37])
 def test_gates(self):
  s=dict(kind='slide',run_m=50,rise_m=10,M=1,eta=1,name='control');self.assertEqual(screen([s])['status'],'in range')
  for d in [dict(run_m=49),dict(run_m=251),dict(rise_m=9),dict(kind='lift')]:self.assertEqual(screen([s|d])['status'],'fails')
  for v in [-1,math.nan,math.inf,'1',True]:
   with self.assertRaises(ValueError):screen([s|dict(run_m=v)])
 def test_receipts(self):
  receipts=json.loads((ROOT/'competition/receipts.json').read_text());self.assertEqual(len(receipts),32)
  for i in ['V001','V002']:
   version=[x for x in receipts if x['version']==i]; prop=[x for x in version if x['role']=='proposal'];rev=[x for x in version if x['role']=='review']
   self.assertLessEqual(max(x['ended'] for x in prop),min(x['started'] for x in rev));self.assertLessEqual(next(x['ended'] for x in prop if x['team']=='H'),min(x['started'] for x in prop if x['team']!='H'))
   for t in ALL:
    self.assertEqual(len(set(x['model'].split('/')[0] for x in version if x['team']==t)),2)
   for x in version:
    path=ROOT/'teams'/x['team']/i/(x['role']+'.json');self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),x['sha256'])
  sealed=(ROOT/'competition/H-brief.txt').read_bytes();self.assertEqual(hashlib.sha256(sealed).hexdigest(),next(x['input_hash'] for x in receipts if x['team']=='H' and x['role']=='proposal' and x['version']=='V001'))
 def test_cases(self):
  n=0
  for t in ALL:
   for v in ['V001','V002']:
    p=ROOT/'teams'/t/v;d=json.loads((p/'proposal.json').read_text());rs=grid(d['stages']);n+=len(rs);saved=json.loads((p/'screen.json').read_text())
    for r,e in zip(rs,saved,strict=True):
     self.assertEqual((r['peak'],r['status']),(e['peak'],e['status']));self.assertAlmostEqual(r['work_J'],e['work_J']);self.assertEqual(r['events'][-1]['z1'],r['rise'])
    if v=='V001' and t in 'DF':self.assertEqual(rs[3]['status'],'fails')
    if v=='V002' and t in 'DG':self.assertEqual(rs[2]['peak'],123)
  self.assertEqual(n,96)
 def test_audit(self):
  self.assertEqual(math.ceil(24525/(3*.75*200)),55);self.assertEqual(math.ceil(24525/(4*.75*200)),41)
  self.assertGreater(.2,10/60);self.assertEqual(1680*2*1.2,4032)
  e,x=build();self.assertTrue(all(i['teams'] for i in e+x));self.assertEqual(len(set(i['id'] for i in e+x)),len(e+x))
