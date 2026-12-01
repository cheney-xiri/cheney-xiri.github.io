import {getStore} from '@netlify/blobs';
import {saveVisit,sites} from '../visit-store.mjs';
export default async(request,context)=>{
  const origin=request.headers.get('origin');
  if(!sites.has(origin))return new Response(null,{status:403});
  const headers={'Access-Control-Allow-Origin':origin,'Vary':'Origin','Cache-Control':'no-store'};
  if(request.method!=='POST')return new Response(null,{status:405,headers});
  if(!request.headers.get('content-type')?.startsWith('text/plain'))return new Response(null,{status:415,headers});
  if(Number(request.headers.get('content-length'))>6000)return new Response(null,{status:413,headers});
  const raw=await request.text();if(raw.length>6000)return new Response(null,{status:413,headers});
  let payload;try{payload=JSON.parse(raw);}catch{return new Response(null,{status:400,headers});}
  const ok=await saveVisit(getStore({name:'cheney-visits',consistency:'strong'}),payload,origin,context.ip);
  return new Response(null,{status:ok?204:400,headers});
};
export const config={path:'/visit-event',rateLimit:{windowLimit:90,windowSize:60,aggregateBy:['ip']}};
