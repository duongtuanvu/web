"""Offline, dependency-free checks against the actual migrations and reproducible local fixtures."""
from pathlib import Path
import json,sqlite3,subprocess,sys,unittest
import xml.etree.ElementTree as ET
API=Path(__file__).resolve().parents[1]
PUBLIC=API.parents[0]/'web/public'
class DemoTest(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.db=sqlite3.connect(':memory:')
  for sql in sorted((API/'migrations').glob('*.sql')):cls.db.executescript(sql.read_text())
  cls.seed=(API/'seed.sql').read_text()
  cls.db.executescript(cls.seed)
 @classmethod
 def tearDownClass(cls):cls.db.close()
 def rows(self,tab):
  return {id:dict(json.loads(data),slug=slug) for id,slug,data in self.db.execute('SELECT id,slug,data FROM '+tab)}
 def test_counts_and_idempotence(self):
  props=self.rows('properties')
  self.assertEqual(len(props),72);self.assertEqual(sum(x['status']=='published' for x in props.values()),65)
  for tab,num in [('projects',6),('agents',5),('articles',15),('leads',24),('pages',3),('categories',8)]:self.assertEqual(len(self.rows(tab)),num)
  self.db.executescript(self.seed);self.assertEqual(len(self.rows('properties')),72);self.assertEqual(len(self.rows('leads')),24)
  self.assertEqual(self.db.execute('select count(*) from staff').fetchone()[0],0)
 def test_seed_is_up_to_date(self):
  subprocess.run([sys.executable,str(API/'demo-src/seed.py'),'--check'],check=True)
 def test_matching_and_location(self):
  p=[v for v in self.rows('properties').values() if v['status']=='published']
  predicates=[
   lambda x:x['type']=='apartment' and x['purpose']=='sale' and x['city']=='Hà Nội' and x['price']<3_000_000_000,
   lambda x:x['type']=='apartment' and x['bedrooms']==2 and 2e9<=x['price']<=4e9,
   lambda x:x['type']=='house' and x['district']=='Long Biên' and x['area']>80,
   lambda x:x['type']=='apartment' and x['purpose']=='rent' and x['price']<15e6,
   lambda x:x['type']=='villa' and {'Sân vườn','Gara'}<=set(x['amenities']),
   lambda x:x['type']=='apartment' and x['bedrooms']==3 and {'Ban công','Gần trường học'}<=set(x['amenities'])]
  self.assertTrue(all(any(f(x) for x in p) for f in predicates))
  self.assertEqual({x['city'] for x in p},{'Hà Nội','Hồ Chí Minh','Đà Nẵng'});self.assertEqual(len({x['type'] for x in p}),8)
  self.assertTrue(all(8<x['lat']<24 and 102<x['lng']<110 for x in p))
 def test_relations(self):
  p=self.rows('properties');j=self.rows('projects');a=self.rows('agents');leads=self.rows('leads');cats=self.rows('categories')
  self.assertTrue(all(x['agentId'] in a for x in p.values()))
  for x in p.values():
   if x.get('projectId'):
    z=j[x['projectId']];self.assertEqual((z['city'],z['district']),(x['city'],x['district']))
  self.assertEqual({x['projectId'] for x in p.values() if x.get('projectId')},set(j))
  self.assertTrue(all(v['propertyId'] in p and v['agentId']==p[v['propertyId']]['agentId'] for v in leads.values()))
  self.assertTrue({x['category'] for x in self.rows('articles').values()}<={x['name'] for x in cats.values()})
 def test_demo_visibility_and_privacy(self):
  configs=json.loads(self.db.execute("select data from settings where id='site'").fetchone()[0])
  self.assertFalse(configs['indexEnabled'])
  self.assertEqual(configs['hotline'],'');self.assertEqual(configs['zalo'],'')
  for a in self.rows('agents').values():
   self.assertTrue(a['email'].endswith('@example.invalid'));self.assertFalse(a['phone'] or a['zalo'])
  l=self.rows('leads');self.assertTrue(all(x['phone'].startswith('000000') and x['email'].endswith('@example.invalid') for x in l.values()));self.assertEqual(len({v['status'] for v in l.values()}),7)
  self.assertGreaterEqual(len([x for x in l.values() if x['kind']=='viewing' and x.get('viewingAt')]),6)
  self.assertTrue(all('minh họa' in x['description'] for x in self.rows('properties').values()))
 def test_original_copy_and_media(self):
  articles=list(self.rows('articles').values());self.assertEqual(len({a['body'] for a in articles}),len(articles));self.assertTrue(all(len(a['body'].split('\n\n'))==3 and len(a['body'].split())>=65 for a in articles))
  for tab in ['properties','projects','articles','agents']:
   for x in self.rows(tab).values():
    for asset in (x.get('images') or [])+[x.get(k) for k in ['coverImage','floorPlan','videoUrl','avatar']]:
     if not asset: continue
     self.assertTrue(asset.startswith('/demo/')); f=PUBLIC/asset.lstrip('/'); self.assertTrue(f.is_file(),asset)
     if asset.endswith('.svg'):ET.parse(f)
  self.assertEqual(len(list((PUBLIC/'demo').glob('*.webp'))),24)
if __name__=='__main__': unittest.main(verbosity=2)
