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
  const shown=new Set();
  let cursor='',loading=false;
  async function load(){
    if(loading)return;
    loading=true;more.disabled=true;status.textContent='正在读取…';
    try{
      const endpoint=await origin;
      const data=await request('/api/stages?stage='+encodeURIComponent(stage)+'&cursor='+encodeURIComponent(cursor));
      for(const m of data.items){
        const group=groups.get(m.kind);
        if(!group||!m.id||shown.has(m.id)||m.status!=='public'||m.stage!==stage)continue;
        let item;
        if(m.kind==='note'){
          item=el('article');item.append(el('strong',m.name),el('p',m.text));
        }else{
          item=el('figure');
          const img=el('img'),link=el('a');
          img.alt=m.text||'访客分享的阶段照片';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
          link.href=endpoint+'/api/stages/photo?stage='+encodeURIComponent(stage)+'&id='+encodeURIComponent(m.id);
          link.target='_blank';link.rel='noopener noreferrer';img.src=link.href;link.append(img);item.append(link);
          if(m.text)item.append(el('figcaption',m.text));
        }
        group.querySelector('.guest-public').append(item);
        group.hidden=false;
        shown.add(m.id);
      }
      cursor=data.next||'';
      status.textContent=shown.size?'':'还没有通过审核的投稿。';
      more.hidden=!cursor;more.textContent='查看更多投稿';
    }catch{
      status.textContent='已公开的投稿暂时无法读取。';
      more.hidden=false;more.textContent='重试';
    }finally{
      loading=false;more.disabled=false;
    }
  }
  more.onclick=load;
  if('IntersectionObserver' in window){const ob=new IntersectionObserver(items=>{if(items.some(i=>i.isIntersecting)){ob.disconnect();load();}},{rootMargin:'250px'});ob.observe(approved);}else load();
})();
