import {isIP} from 'node:net';
import pages from './visit-pages.json' with {type:'json'};

const day=86400000;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const sites=new Map([['https://cheney-xiri.github.io','主站'],['https://cheney-xiri.pages.dev','备用站']]);
const dateKey=now=>new Date(now+8*3600000).toISOString().slice(0,10);
const countKey=(host,now)=>'count/'+dateKey(now)+'/'+new URL(host).hostname;
const devices={mobile:'手机',tablet:'平板',desktop:'电脑'};
const stays={short:'不足 10 秒',medium:'10–29 秒',long:'30–59 秒',minute:'至少 1 分钟'};
const sections={home:'首页',about:'关于我',craft:'技艺',figures:'仰止',pastimes:'志趣',works:'作品',writing:'文存',journey:'行旅',travels:'足迹',interaction:'互动',books:'读书'};
function parseCount(payload){
  const [kind,a,b,c,...rest]=payload.split(':');
  if(payload==='count')return {open:true};
  if(kind==='stay'&&Object.hasOwn(stays,a)&&b===undefined)return {stay:a};
  if(rest.length||kind!=='open'||!Object.hasOwn(devices,a))return null;
  if(b===undefined)return {open:true,device:a};
  if(!Object.hasOwn(sections,b)||!Object.hasOwn(sections,c)||b===c)return null;
  return {open:true,device:a,flow:b+'>'+c};
}
function increment(counts,key){
  if(key)counts[key]=(counts[key]||0)+1;
}
function aggregate(value){
  if(value&&typeof value==='object')return value;
  return {count:Number.isSafeInteger(value)?value:0,device:{},stay:{},flow:{}};
}
export async function countVisit(store,origin,now=Date.now(),payload='count'){
  if(!sites.has(origin))return false;
  const event=parseCount(payload);if(!event)return false;
  const key=countKey(origin,now);
  for(let i=0;i<8;i++){
    const old=await store.getWithMetadata(key,{type:'json'});
    const current=aggregate(old?.data);
    if(event.open)current.count++;
    increment(current.device,event.device);
    increment(current.stay,event.stay);
    increment(current.flow,event.flow);
    const result=await store.setJSON(key,current,old?{onlyIfMatch:old.etag}:{onlyIfNew:true});
    if(result.modified)return true;
  }
  throw Error('写入冲突');
}
export async function todayVisitCounts(store,now=Date.now()){
  return await Promise.all([...sites].map(async ([host,site])=>{
    const {count,device,stay,flow}=aggregate(await store.get(countKey(host,now),{type:'json'}));
    const rows=(counts,labels)=>Object.entries(labels).map(([k,label])=>({label,count:counts[k]||0}));
    const movements=Object.entries(flow).filter(([,n])=>n>=5).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([pair,count])=>{
      const [from,to]=pair.split('>');return {label:sections[from]+' → '+sections[to],count};
    });
    return {site,count,devices:rows(device,devices),stays:rows(stay,stays),movements};
  }));
}
export function isExpiredVisitKey(key,now=Date.now()){
  const [prefix,date]=key.split('/');
  return prefix==='count'?date<dateKey(now-7*day):Number(prefix)<now-7*day;
}
const actions=new Map(Object.entries({enter:'进入页面',visible:'返回页面',hidden:'页面转入后台',photo:'查看图片',gallery:'展开相册',expand:'展开内容',topic:'选择专题',variation:'选择棋谱变化',external:'打开站外链接',play:'播放媒体',pause:'暂停媒体'}));
for(const [id,label] of Object.entries({'marquez-93':'车手档案','marquez-machines':'赛车与车队','marquez-replays':'经典分站','marquez-comeback':'伤后复出','marquez-cornering':'压弯解析','marquez-valencia-2026':'2026 赛季纪事',motogp:'MotoGP','isle-of-man-tt':'曼岛 TT',wsbk:'WSBK',ewc:'EWC',mxgp:'MXGP'}))actions.set(id,'打开'+label);
export function maskIP(ip=''){
  if(ip.startsWith('::ffff:')&&isIP(ip.slice(7))===4)ip=ip.slice(7);
  if(isIP(ip)===4)return ip.split('.').slice(0,3).join('.')+'.0/24';
  if(isIP(ip)===6){
    const [left,right]=ip.split('::'),head=left?left.split(':'):[],tail=right?right.split(':'):[];
    return [...head,...Array(Math.max(0,8-head.length-tail.length)).fill('0'),...tail].slice(0,3).map(x=>parseInt(x,16).toString(16)).join(':')+'::/48';
  }
  return '未知';
}
export async function saveVisit(store,b,origin,ip,now=Date.now()){
  if(!b||b.consent!==true||!sites.has(origin)||!uuid.test(b.session)||!uuid.test(b.view)||!Object.hasOwn(pages,b.page)||
    !Number.isSafeInteger(b.start)||b.start<now-day||b.start>now+60000||!Number.isSafeInteger(b.seq)||b.seq<1||
    !Number.isFinite(b.seconds)||b.seconds<0||!Array.isArray(b.events)||b.events.length>32)return false;
  const events=[];
  for(const pair of b.events){
    if(!Array.isArray(pair)||!Number.isInteger(pair[0])||pair[0]<0||pair[0]>86400||!actions.has(pair[1]))return false;
    events.push([pair[0],actions.get(pair[1])]);
  }
  const key=b.start+'/'+b.view;
  for(let i=0;i<3;i++){
    const old=await store.getWithMetadata(key,{type:'json'});
    if(old&&(old.data.session!==b.session||old.data.site!==sites.get(origin)||old.data.page!==b.page))return false;
    if(old&&old.data.seq>=b.seq)return true;
    const record={session:b.session,site:sites.get(origin),page:b.page,start:b.start,seq:b.seq,events,
      seconds:Math.min(Math.floor(b.seconds),Math.max(0,Math.ceil((now-b.start)/1000))),
      device:['手机','平板','电脑'].includes(b.device)?b.device:'未知',network:old?.data.network||maskIP(ip),
      source:b.test===true?'站点连接测试':['站内','搜索引擎','其他网站'].includes(b.source)?b.source:'来源未提供'};
    const result=await store.setJSON(key,record,old?{onlyIfMatch:old.etag}:{onlyIfNew:true});
    if(result.modified)return true;
  }
  throw Error('写入冲突');
}
export async function recentVisits(store){
  const {blobs}=await store.list(), keys=blobs.map(b=>b.key).filter(k=>Number(k.split('/')[0])>=Date.now()-7*day).sort().reverse().slice(0,200);
  const groups=new Map();
  for(let i=0;i<keys.length;i+=16){
    const batch=await Promise.all(keys.slice(i,i+16).map(k=>store.get(k,{type:'json'})));
    for(const r of batch.filter(Boolean)){
      const id=r.site+'/'+r.session;
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(r);
    }
  }
  return [...groups.values()].map(rows=>{
    rows.sort((a,b)=>a.start-b.start);const first=rows[0];
    return {site:first.site,network:first.network,device:first.device,start:first.start,source:first.source,
      views:rows.map(r=>({start:r.start,page:pages[r.page],seconds:r.seconds,events:r.events}))};
  });
}
