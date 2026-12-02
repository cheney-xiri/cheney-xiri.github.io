(() => {
  'use strict';
  const root=document.querySelector('.stage-guestbook');if(!root)return;
  const stage=document.body.dataset.journeyStage;
  const origin=fetch('/assets/interaction-service.json',{cache:'no-cache'}).then(r=>r.json()).then(c=>new URL(c.url).origin);
  const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
  async function request(path,options={}){
    const r=await fetch(await origin+path,{...options,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});
    const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'服务暂时无法连接，请稍后重试。');return data;
  }
  async function encode(file){
    if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('请选择 20 MB 以内的 JPG、PNG 或 WebP 照片。');
    const url=URL.createObjectURL(file);
    try{const img=new Image();img.src=url;await img.decode();const scale=Math.min(1,1280/Math.max(img.width,img.height));
      const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
      const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
      return c.toDataURL('image/jpeg',.76).split(',')[1];
    }finally{URL.revokeObjectURL(url);}
  }
  for(const column of root.querySelectorAll('[data-guest-kind]')){
    const kind=column.dataset.guestKind,form=column.querySelector('form'),status=form.querySelector('[role=status]'),button=form.querySelector('button');
    form.addEventListener('submit',async e=>{e.preventDefault();if(button.disabled)return;button.disabled=true;status.textContent='正在提交…';
      try{const fields=new FormData(form);const body={stage,kind,name:fields.get('name')||'',text:fields.get('text')||'',agree:fields.has('agree')};
        if(kind==='photo')body.image=await encode(fields.get('image'));
        await request('/stage-submit',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(body)});
        form.reset();status.textContent='投稿已收到，审核通过后会在下方公开。';
      }catch(err){status.textContent=err.message;}finally{button.disabled=false;}
    });
  }
  const approved=root.querySelector('.guest-approved');
  const status=approved.querySelector('.guest-feed-status'),more=approved.querySelector('.guest-feed-more');
  const groups=new Map([...approved.querySelectorAll('[data-approved-kind]')].map(g=>[g.dataset.approvedKind,g]));
  const entries=new Map();
  let cursor='',loading=false,nearby=false,loadedPages=0,retryMore=false;
  const getPage=next=>request('/api/stages?stage='+encodeURIComponent(stage)+'&cursor='+encodeURIComponent(next));
  function makeItem(m,endpoint){
    if(m.kind==='note'){
      const article=el('article');article.append(el('strong',m.name),el('p',m.text));return article;
    }
    const figure=el('figure'),img=el('img'),link=el('a');
    img.alt=m.text||'访客分享的阶段照片';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
    link.href=endpoint+'/api/stages/photo?stage='+encodeURIComponent(stage)+'&id='+encodeURIComponent(m.id);
    link.target='_blank';link.rel='noopener noreferrer';img.src=link.href;link.append(img);figure.append(link);
    if(m.text)figure.append(el('figcaption',m.text));
    return figure;
  }
  function render(items,endpoint,append){
    const next=append?new Map(entries):new Map(), byKind=new Map([...groups.keys()].map(kind=>[kind,[]]));
    for(const m of items){
      if(!groups.has(m.kind)||!m.id||next.has(m.id)||m.status!=='public'||m.stage!==stage)continue;
      next.set(m.id,entries.get(m.id)||{kind:m.kind,node:makeItem(m,endpoint)});
    }
    for(const value of next.values())byKind.get(value.kind).push(value.node);
    for(const [kind,group] of groups){
      const list=group.querySelector('.guest-public'),nodes=byKind.get(kind);
      if(list.children.length!==nodes.length||nodes.some((node,i)=>list.children[i]!==node))list.replaceChildren(...nodes);
      group.hidden=!nodes.length;
    }
    entries.clear();
    for(const [id,value] of next)entries.set(id,value);
  }
  async function load({append=false,quiet=false}={}){
    if(loading)return;
    loading=true;more.disabled=true;
    if(!quiet)status.textContent='正在读取…';
    try{
      const endpoint=await origin,items=[];
      const pageLimit=append?1:Math.max(1,loadedPages);
      let next=append?cursor:'',readPages=0;
      do{
        const data=await getPage(next);
        items.push(...data.items);next=data.next||'';readPages++;
      }while(next&&readPages<pageLimit);
      render(items,endpoint,append);
      cursor=next;loadedPages=append?loadedPages+readPages:readPages;retryMore=false;
      status.textContent='';more.hidden=!cursor;more.textContent='查看更多投稿';
    }catch{
      if(!quiet){
        retryMore=append;status.textContent='公开投稿暂时无法读取。';
        more.hidden=false;more.textContent='重试';
      }
    }finally{
      loading=false;more.disabled=false;
    }
  }
  more.onclick=()=>load({append:more.textContent==='重试'?retryMore:true});
  function refresh(){
    if(nearby&&!document.hidden)load({quiet:loadedPages>0});
  }
  if('IntersectionObserver' in window){
    const ob=new IntersectionObserver(items=>{nearby=items.some(i=>i.isIntersecting);refresh();},{rootMargin:'300px'});
    ob.observe(approved);
  }else{nearby=true;refresh();}
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
  window.setInterval(refresh,25000);
  if('BroadcastChannel' in window){
    const channel=new BroadcastChannel('cheney-journey-public');
    channel.onmessage=event=>{if(event.data===stage)refresh();};
  }
})();
