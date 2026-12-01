import test from 'node:test';
import assert from 'node:assert/strict';
import {saveVisit,recentVisits,maskIP} from '../services/interaction/visit-store.mjs';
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
