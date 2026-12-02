(() => {
  'use strict';
  const boot=document.currentScript;
  if(window.top!==window||!boot?.dataset.page||!['cheney-xiri.github.io','cheney-xiri.pages.dev'].includes(location.hostname))return;
  const page=boot.dataset.page,endpoint=boot.dataset.endpoint;
  const choiceKey='cheney-visit-choice-1',sessionKey='cheney-visit-session-1';
  let choice;
  try{choice=localStorage.getItem(choiceKey);}catch{return;}
  const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
  const box=node('details','');box.className='visit-preferences';
  const toggle=node('summary','隐私设置');
  const panel=node('div','');panel.className='visit-choice';
  box.append(toggle,panel);
  const footer=document.querySelector('.colophon, main > footer, body > footer');
  if(footer)footer.append(box);
  else{
    const end=node('footer','');end.className='visit-footer';end.append(box);
    (document.querySelector('main')||document.body).append(end);
  }
  let active=false,session,view,start,events,seq,elapsed,lastTick,timer,pending;
  function preferences(){
    const allow=node('button','允许统计'),deny=node('button','仅浏览');
    allow.type=deny.type='button';
    panel.replaceChildren(node('strong','访问统计由你选择'),node('p','同意后向境外 Netlify 服务发送访问页面、操作类别、前台停留时长和设备类型。服务接收公网出口 IP，统计库仅保存截短网段。记录在七天后按小时清理，可随时关闭。'),allow,deny);
    allow.onclick=()=>choose('yes');deny.onclick=()=>choose('no');
  }
  function close(){box.open=false;}
  function choose(value){
    try{localStorage.setItem(choiceKey,value);}catch{return;}
    if(value==='yes')begin();else stop();close();toggle.focus();
  }
  preferences();
  function stop(){active=false;clearInterval(timer);clearTimeout(pending);sessionStorage.removeItem(sessionKey);}
  function source(){try{const host=new URL(document.referrer).hostname;if(host===location.hostname)return '站内';return /(^|\.)(baidu\.com|bing\.com|google\.com)$/.test(host)?'搜索引擎':'其他网站';}catch{return '来源未提供';}}
  const ref=source();
  function begin(){
    if(active)return;
    let prior;try{prior=JSON.parse(sessionStorage.getItem(sessionKey));}catch{}
    start=Date.now();session=prior&&start-prior.last<1800000?prior.id:crypto.randomUUID();
    active=true;view=crypto.randomUUID();events=[[0,'enter']];seq=0;elapsed=0;
    lastTick=document.hidden?null:performance.now();flush();
    timer=setInterval(()=>{if(!document.hidden)flush();},60000);
  }
  function flush(){
    if(!active)return;const now=performance.now();if(lastTick!==null)elapsed+=now-lastTick;
    lastTick=document.hidden?null:now;
    sessionStorage.setItem(sessionKey,JSON.stringify({id:session,last:Date.now()}));
    const ua=navigator.userAgent;
    const device=/iPad|Tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua))||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'平板':/Mobile|iPhone/i.test(ua)?'手机':'电脑';
    const body=JSON.stringify({consent:true,page,session,view,start,seq:++seq,seconds:elapsed/1000,events,device,source:ref,test:new URLSearchParams(location.search).get('visit_test')==='1'});
    fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain'},body,credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
  }
  function record(code,immediate=false){
    if(!active)return;
    if(events.length===32)events.splice(1,1);
    events.push([Math.min(86400,Math.floor((Date.now()-start)/1000)),code]);
    clearTimeout(pending);if(immediate)flush();else pending=setTimeout(flush,1500);
  }
  document.addEventListener('visibilitychange',()=>record(document.hidden?'hidden':'visible',true));
  window.addEventListener('pagehide',()=>{if(active){flush();lastTick=null;}});
  window.addEventListener('pageshow',e=>{if(e.persisted&&active){lastTick=document.hidden?null:performance.now();record('visible',true);}});
  document.addEventListener('click',e=>{
    if(!active||box.contains(e.target)||e.target===toggle)return;
    const link=e.target.closest('a[href]');
    if(link&&/^https?:$/.test(link.protocol)&&link.origin!==location.origin)return record('external');
    const controls=e.target.closest('button[aria-controls]')?.getAttribute('aria-controls');
    if(controls&&['marquez-93','marquez-machines','marquez-replays','marquez-comeback','marquez-cornering','marquez-valencia-2026','motogp','wsbk','ewc','mxgp','isle-of-man-tt'].includes(controls))return record(controls);
    if(controls&&page==='pastimes/motorcycle.html')return record('topic');
    if(e.target.closest('summary'))return record('expand');
    if(e.target.closest('a img,button img'))record('photo');
  },true);
  document.addEventListener('change',e=>{if(e.target.matches('.module-chooser select'))record('topic');},true);
  for(const kind of ['play','pause'])document.addEventListener(kind,e=>{if(e.target.matches('audio,video'))record(kind);},true);
  window.addEventListener('storage',e=>{if(e.key===choiceKey||e.key===null){if(e.newValue==='yes')begin();else stop();close();}});
  if(choice==='yes')begin();
})();
