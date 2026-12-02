import {getStore} from '@netlify/blobs';
import {isExpiredVisitKey} from '../visit-store.mjs';
export default async()=>{
  const store=getStore({name:'cheney-visits',consistency:'strong'}),now=Date.now();
  for await(const {blobs} of store.list({paginate:true})){
    const expired=blobs.filter(b=>isExpiredVisitKey(b.key,now));
    for(let i=0;i<expired.length;i+=24)await Promise.all(expired.slice(i,i+24).map(b=>store.delete(b.key)));
  }
};
export const config={schedule:'12 * * * *'};
