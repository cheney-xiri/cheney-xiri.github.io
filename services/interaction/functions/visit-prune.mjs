import {getStore} from '@netlify/blobs';
export default async()=>{
  const store=getStore({name:'cheney-visits',consistency:'strong'}),cutoff=Date.now()-7*86400000;
  for await(const {blobs} of store.list({paginate:true})){
    const expired=blobs.filter(b=>Number(b.key.split('/')[0])<cutoff);
    for(let i=0;i<expired.length;i+=24)await Promise.all(expired.slice(i,i+24).map(b=>store.delete(b.key)));
  }
};
export const config={schedule:'12 * * * *'};
