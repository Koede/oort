import unittest,os,sys,json,shutil,io,contextlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import oortdata,oortcheck
from oortdata import ROOT
TMP=os.path.join(ROOT,'mods','zz_test')
def run(strict=False):
    b=io.StringIO()
    with contextlib.redirect_stdout(b): rc=oortcheck.validate_all(strict=strict)
    return rc,b.getvalue()
def mod(files):
    shutil.rmtree(TMP,ignore_errors=True)
    for p,o in files.items():
        os.makedirs(os.path.dirname(os.path.join(TMP,p)),exist_ok=True);json.dump(o,open(os.path.join(TMP,p),'w'))
class T(unittest.TestCase):
    def tearDown(self): shutil.rmtree(TMP,ignore_errors=True)
    M={'mod.json':{'id':'zz_test','name':'t','version':'1.0.0','format':1}}
    def test_core_and_sample_mod_valid(self): self.assertEqual(run()[0],0)
    def test_pack_applies_mod(self):
        oortcheck.pack();d=json.load(open(os.path.join(ROOT,'dist','oort-data.json')))
        self.assertEqual({i['id']:i for i in d['data']['items']}['bread']['price_td'],9)
        self.assertIn('honey_and_hearth:honey',{i['id'] for i in d['data']['items']});self.assertIn('fr',d['languages'])
    def bad(self,files,needle):
        mod({**self.M,**files});rc,out=run();self.assertEqual(rc,1,out);self.assertIn(needle,out)
    def test_unprefixed_id(self): self.bad({'data/items.json':{'records':[{'id':'zzz','name':'x.zz_test.a'}]}},'must start with "zz_test:"')
    def test_bad_string_key(self): self.bad({'strings/en.json':{'item.rogue.label':'x'}},'must start with "x.zz_test."')
    def test_missing_string(self): self.bad({'data/items.json':{'records':[{'id':'zz_test:a','name':'x.zz_test.nothere'}]}},'missing')
    def test_unknown_item_ref(self): self.bad({'data/items.json':{'records':[{'id':'zz_test:a','name':'item.bread.label'}]},'data/shops.json':{'records':[{'id':'zz_test:s','name':'item.bread.label','stock':[{'item':'nope'}]}]}},'not in items')
    def test_schema_error(self): self.bad({'data/items.json':{'records':[{'id':'zz_test:a','name':'item.bread.label','price_td':-4}]}},'minimum')
    def test_schedule_gap(self): self.bad({'data/schedules.json':{'patch':{'templates':{'bakers':{'A':[{'from':0,'to':5,'activity':'sleep','at':'home'}]}}}}},'cover hours')
    def test_missing_requirement(self): self.bad({'mod.json':{**self.M['mod.json'],'requires':['ghost']}},'requires mod')
    def test_positional_placeholder(self): self.bad({'strings/en.json':{'x.zz_test.a':'Hello {0}'}},'positional')
if __name__=='__main__': unittest.main(verbosity=1)
