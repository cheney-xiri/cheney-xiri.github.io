import {submitStage} from '../stage-store.mjs';
import {sites} from '../visit-store.mjs';
export default async(request)=>{
  const origin=request.headers.get('origin'),headers={'Vary':'Origin','Cache-Control':'no-store','Content-Type':'application/json'};
  if(!sites.has(origin))return new Response(null,{status:403});
  headers['Access-Control-Allow-Origin']=origin;
  const send=(data,status)=>new Response(JSON.stringify(data),{status,headers});
  if(request.method!=='POST')return send({error:'请使用投稿表单'},405);
  if(!request.headers.get('content-type')?.startsWith('text/plain'))return send({error:'投稿格式无效'},415);
  if(Number(request.headers.get('content-length'))>1300000)return send({error:'照片过大'},413);
  const raw=await request.text();if(raw.length>1300000)return send({error:'照片过大'},413);
  let b;try{b=JSON.parse(raw);}catch{return send({error:'投稿格式无效'},400);}
  try{await submitStage(b);return send({ok:true,status:'pending'},201);}
  catch(e){return send({error:e.status?e.message:'暂时无法保存，请稍后重试'},e.status||503);}
};
export const config={path:'/stage-submit',rateLimit:{windowLimit:20,windowSize:60,aggregateBy:['ip']}};
