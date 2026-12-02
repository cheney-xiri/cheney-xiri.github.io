(() => {
  'use strict';
  const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
  const button=(title,fn)=>{const b=el('button',title);b.type='button';b.onclick=fn;return b;};
  let abort;
  function mount(root,ctx){
    abort?.abort();abort=new AbortController();
    const service=window.CHENEY_INTERACTION_SERVICE,panel=el('section'),area=el('section');
    panel.className='full-panel guest-review';root.className='workspace full';root.replaceChildren(panel);
    const groups=[['行旅 · 你对我的看法',[['junior','初中'],['senior','高中'],['university','大学']]],['互动',[['wall','题壁'],['ally','结盟'],['featured','题跋'],['letter','尺素']]]];
    let current='junior',version=0;const buttons=new Map(),labels=new Map(groups.flatMap(g=>g[1]));
    for(const [title,entries] of groups){const group=el('div');group.className='site-tools';group.append(el('strong',title));
      for(const [key,title] of entries){const b=button(title,()=>open(key));buttons.set(key,b);group.append(b);}panel.append(group);}
    panel.append(area);
    const valid=(ticket)=>ctx.isCurrent()&&area.isConnected&&ticket===version;
    async function open(key){
      window.CHENEY_ADMIN_INBOX.dispose();current=key;const ticket=++version;
      for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===key));
      area.replaceChildren();if(groups[1][1].some(([id])=>id===key)){
        await window.CHENEY_ADMIN_INBOX.mount(area,{...ctx,isCurrent:()=>valid(ticket)},key);return;
      }
      area.append(el('h2',labels.get(key)+' · 访客投稿'));
      if(!service.authenticated){
        const form=el('form'),label=el('label','私人信箱密码'),input=el('input'),submit=el('button','解锁投稿审核'),note=el('p');
        form.className='editor-form';input.type='password';input.required=true;input.autocomplete='current-password';label.append(input);submit.type='submit';form.append(label,submit,note);area.append(form);
        form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;try{await service.login(input.value);input.value='';if(valid(ticket))open(key);}catch(err){note.textContent=err.message;submit.disabled=false;}};return;
      }
      const list=el('div'),status=el('p');status.setAttribute('role','status');area.append(button('刷新投稿',()=>open(key)),status,list);
      async function fetchPage(cursor=''){
        status.textContent='正在读取…';
        try{const data=await service.request('/api/admin/stages?stage='+key+'&cursor='+encodeURIComponent(cursor),{admin:true});if(!valid(ticket))return;
          for(const m of data.items){
            const card=el('article');card.className='message-card';
            card.append(el('small',(m.status==='public'?'已公开':'待审核')+' · '+(m.kind==='photo'?'照片':'留言')),
              el('h3',m.name),el('time',new Date(m.created).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})),el('p',m.text));
            if(m.kind==='photo'){const see=button('查看投稿照片',async()=>{see.disabled=true;try{const d=await service.request('/api/admin/stages/photo?stage='+key+'&id='+m.id,{admin:true});if(!valid(ticket))return;const img=el('img');img.style.maxWidth='100%';img.alt=m.text||'投稿照片';img.src='data:image/jpeg;base64,'+d.image;see.replaceWith(img);}catch(err){ctx.status(err.message,true);see.disabled=false;}});card.append(see);}
            async function decide(decision){
              if(decision==='delete'&&!confirm('删除这项投稿？'))return;
              for(const b of card.querySelectorAll('button'))b.disabled=true;
              try{
                await service.request('/api/admin/stages',{method:'POST',admin:true,body:{stage:key,id:m.id,decision}});
                try{
                  const channel=new BroadcastChannel('cheney-journey-public');
                  channel.postMessage(key);channel.close();
                }catch{}
                if(valid(ticket)){
                  ctx.status(decision==='publish'?'已公开到'+labels.get(key)+'页面的「留言与留影」。':'已删除这项投稿。');
                  await open(key);
                }
              }
              catch(err){ctx.status(err.message,true);for(const b of card.querySelectorAll('button'))b.disabled=false;}
            }
            if(m.status!=='public')card.append(button('审核并公开',()=>decide('publish')));
            card.append(button('删除',()=>decide('delete')));list.append(card);
          }
          status.textContent=!cursor&&!data.items.length?'这个阶段暂无投稿。':'';
          if(data.next){const more=button('读取更多',()=>{more.remove();fetchPage(data.next);});list.append(more);}
        }catch(err){if(valid(ticket))status.textContent=err.message;}
      }
      await fetchPage();
    }
    window.addEventListener('cheney-inbox-locked',()=>{if(ctx.isCurrent()&&area.isConnected&&groups[0][1].some(([id])=>current===id))open(current);},{signal:abort.signal});
    open(current);
  }
  window.CHENEY_VISITOR_HUB={mount};
})();
