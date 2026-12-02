import test from 'node:test';
import assert from 'node:assert/strict';
import {saveVisit,recentVisits,maskIP,countVisit,todayVisitCounts,isExpiredVisitKey} from '../services/interaction/visit-store.mjs';
import {createInteractionGateway} from '../server/interaction-gateway.mjs';

test('consented snapshots stay ordered, masked, scoped to public pages and readable only after owner login',async()=>{
  const rows=new Map(),store={
    getWithMetadata:async k=>rows.get(k)||null,
    setJSON:async(k,data)=>{rows.set(k,{data,etag:String(data.seq)});return {modified:true};},
    list:async()=>({blobs:[...rows.keys()].map(key=>({key}))}),get:async k=>rows.get(k)?.data
  };
  const origin='https://cheney-xiri.github.io',ip='203.0.113.29';
  const view={view:crypto.randomUUID(),session:crypto.randomUUID(),consent:true,start:Date.now()-10000,seq:2,seconds:8,
    events:[[0,'enter'],[6,'marquez-replays']],page:'pastimes/motorcycle.html',device:'手机'};
  assert.equal(await saveVisit(store,{...view,consent:false},origin,ip),false);
  assert.equal(await saveVisit(store,{...view,page:'interaction/letter.html'},origin,ip),false);
  assert.equal(await saveVisit(store,view,origin,ip),true);
  await saveVisit(store,{...view,seq:1,events:[]},origin,ip);
  assert.equal(maskIP('2001:db8:34:1234::1'),'2001:db8:34::/48');
  const raw=new Map(),kv={get:async k=>JSON.parse(raw.get(k)||'null'),put:async(k,v)=>raw.set(k,v),delete:async k=>raw.delete(k)};
  const gateway=createInteractionGateway(kv,'site-test-password-8673',{readVisits:()=>recentVisits(store)});
  const url='https://example.org/api/admin/';
  assert.equal((await gateway(new Request(url+'visits'))).status,401);
  const login=await gateway(new Request(url+'login',{method:'POST',headers:{Origin:origin},body:JSON.stringify({password:'site-test-password-8673'})}));
  const {sessionToken}=await login.json();
  const res=await gateway(new Request(url+'visits',{headers:{Authorization:'Bearer '+sessionToken,Origin:origin}}));
  const {visits}=await res.json();assert.equal(visits.length,1);assert.equal(visits[0].network,'203.0.113.0/24');
  assert.deepEqual(visits[0].views[0].events,[[0,'进入页面'],[6,'打开经典分站']]);
  assert.equal(JSON.stringify(visits).includes(ip),false);
});

test('default counting saves only daily site totals and uses the Beijing date',async()=>{
  const rows=new Map(),store={getWithMetadata:async k=>rows.has(k)?{data:rows.get(k),etag:'1'}:null,
    setJSON:async(k,n)=>{rows.set(k,n);return {modified:true};},get:async k=>rows.get(k)};
  const first=Date.parse('2026-12-01T15:59:00Z'),next=first+120000,main='https://cheney-xiri.github.io',mirror='https://cheney-xiri.pages.dev';
  assert.equal(await countVisit(store,'https://example.org',first),false);
  await countVisit(store,main,first);
  await countVisit(store,main,next,'open:mobile:home:pastimes');
  await countVisit(store,main,next,'stay:medium');
  await countVisit(store,mirror,next);
  assert.equal(await countVisit(store,main,next,'open:mobile:home:192.0.2.1'),false);
  assert.equal(await countVisit(store,main,next,'open:mobile:home:admin'),false);
  const [initial]=await todayVisitCounts(store,next);
  assert.equal(initial.count,1);
  assert.deepEqual(initial.movements,[]);
  for(let i=0;i<4;i++)await countVisit(store,main,next,'open:mobile:home:pastimes');
  const [primary,backup]=await todayVisitCounts(store,next);
  assert.deepEqual(primary.movements,[{label:'首页 → 志趣',count:5}]);
  assert.equal(primary.devices[0].count,5);
  assert.equal(primary.stays[1].count,1);
  assert.equal(backup.count,1);
  assert.deepEqual([...rows.keys()],['count/2026-12-01/cheney-xiri.github.io','count/2026-12-02/cheney-xiri.github.io','count/2026-12-02/cheney-xiri.pages.dev']);
  assert.deepEqual(rows.get('count/2026-12-02/cheney-xiri.github.io'),{count:5,device:{mobile:5},stay:{medium:1},flow:{'home>pastimes':5}});
  assert.equal(isExpiredVisitKey('count/2026-11-24/cheney-xiri.github.io',next),true);
});
