import {getStore} from '@netlify/blobs';
import {randomUUID} from 'node:crypto';
export const stages=['junior','senior','university'];
const store=()=>getStore({name:'cheney-stage-submissions',consistency:'strong'});
const bad=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
function check(stage,id){
  if(!stages.includes(stage)||!/^\d{13}-[a-f0-9-]{36}$/.test(id||''))bad('未找到投稿',404);
  return stage+'/'+id;
}
export async function submitStage(b,db=store()){
  if(!b||!stages.includes(b.stage)||!['note','photo'].includes(b.kind)||b.confirm||b.agree!==true)bad('请核对阶段和投稿内容。');
  const text=clean(b.text,b.kind==='photo'?120:800),name=clean(b.name,32)||'访客';
  let bytes=new Uint8Array();
  if(b.kind==='photo'){
    if(typeof b.image!=='string'||b.image.length>1250000||!/^[A-Za-z0-9+/]+=*$/.test(b.image))bad('照片过大或格式不支持。');
    bytes=Buffer.from(b.image,'base64');
    if(bytes.length<12||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)bad('请选择可读取的照片。');
  }else if(text.length<2)bad('请至少写两个字。');
  const created=Date.now(),id=String(created)+'-'+randomUUID();
  await db.set(check(b.stage,id),bytes,{onlyIfNew:true,metadata:{id,stage:b.stage,kind:b.kind,status:'pending',created,name,text}});
}
export async function listStage(stage,owner,cursor='',db=store()){
  if(!stages.includes(stage))bad('阶段无效');
  const {blobs}=await db.list({prefix:stage+'/'}),rows=[];
  const keys=blobs.map(b=>b.key).sort().reverse().filter(k=>!cursor||k<stage+'/'+cursor);
  for(let i=0;i<keys.length&&rows.length<25;i+=24){
    const batch=await Promise.all(keys.slice(i,i+24).map(k=>db.getMetadata(k)));
    for(const item of batch)if(item?.metadata&&(owner||item.metadata.status==='public'))rows.push(item.metadata);
  }
  return {items:rows.slice(0,24),next:rows.length>24?rows[23].id:null};
}
export async function stagePhoto(stage,id,owner,db=store()){
  const r=await db.getWithMetadata(check(stage,id),{type:'arrayBuffer'});
  if(!r||r.metadata.kind!=='photo'||(!owner&&r.metadata.status!=='public'))bad('未找到照片',404);
  return Buffer.from(r.data).toString('base64');
}
export async function moderateStage({stage,id,decision},db=store()){
  const key=check(stage,id);
  if(decision==='delete'){await db.delete(key);return {ok:true};}
  if(decision!=='publish')bad('操作无效');
  const r=await db.getWithMetadata(key,{type:'arrayBuffer'});
  if(!r)bad('投稿已移除',404);
  if(r.metadata.status!=='public'){
    const result=await db.set(key,r.data,{onlyIfMatch:r.etag,metadata:{...r.metadata,status:'public'}});
    if(!result.modified)bad('投稿已更新，请刷新。',409);
  }
  return {ok:true};
}
