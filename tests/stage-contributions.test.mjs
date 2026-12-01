import test from 'node:test';
import assert from 'node:assert/strict';
import {submitStage,listStage,stagePhoto,moderateStage} from '../services/interaction/stage-store.mjs';
import {createInteractionGateway} from '../server/interaction-gateway.mjs';

test('stage notes and photos stay private until approved, stay in their own stage and disappear after deletion',async()=>{
  const rows=new Map();
  const db={set:async(k,data,o)=>{rows.set(k,{data,metadata:o.metadata,etag:'one'});return {modified:true};},
    list:async({prefix})=>({blobs:[...rows.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))}),
    getMetadata:async k=>rows.get(k),getWithMetadata:async k=>rows.get(k),delete:async k=>rows.delete(k)};
  for(const stage of ['junior','senior','university']){
    await submitStage({stage,kind:'note',agree:true,text:'来自这个阶段的留言'},db);
    await submitStage({stage,kind:'photo',agree:true,image:Buffer.from([255,216,255,224,0,8,1,2,3,4,255,217]).toString('base64')},db);
    const admin=await listStage(stage,true,'',db);assert.equal(admin.items.length,2);
    assert.equal((await listStage(stage,false,'',db)).items.length,0);
    const id=admin.items.find(m=>m.kind==='photo').id;
    await assert.rejects(stagePhoto(stage,id,false,db),e=>e.status===404);
    assert.ok(await stagePhoto(stage,id,true,db));
    await moderateStage({stage,id,decision:'publish'},db);
    assert.equal((await listStage(stage,false,'',db)).items[0].id,id);
    assert.ok(await stagePhoto(stage,id,false,db));
    await moderateStage({stage,id,decision:'delete'},db);
    await assert.rejects(stagePhoto(stage,id,false,db));
  }
  const gate=createInteractionGateway({get:async()=>null},'example-strong-password');
  for(const path of ['/api/admin/stages?stage=junior','/api/admin/stages/photo?stage=senior'])assert.equal((await gate(new Request('https://example.org'+path))).status,401);
});
