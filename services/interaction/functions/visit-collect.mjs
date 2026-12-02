import {getStore} from '@netlify/blobs';
import {countVisit,sites} from '../visit-store.mjs';
export default async(request)=>{
  const origin=request.headers.get('origin');
  if(!sites.has(origin))return new Response(null,{status:403});
  const headers={'Access-Control-Allow-Origin':origin,'Vary':'Origin','Cache-Control':'no-store'};
  if(request.method!=='POST')return new Response(null,{status:405,headers});
  if(!request.headers.get('content-type')?.startsWith('text/plain'))return new Response(null,{status:415,headers});
  if(Number(request.headers.get('content-length'))>64)return new Response(null,{status:413,headers});
  const body=await request.text();if(body.length>64)return new Response(null,{status:413,headers});
  const ok=await countVisit(getStore({name:'cheney-visits',consistency:'strong'}),origin,Date.now(),body);
  return new Response(null,{status:ok?204:400,headers});
};
export const config={path:'/visit-event',rateLimit:{windowLimit:90,windowSize:60,aggregateBy:['ip']}};
