(() => {
  'use strict';
  const endpoint=document.currentScript?.dataset.endpoint;
  if(!endpoint||window.top!==window||!['cheney-xiri.github.io','cheney-xiri.pages.dev'].includes(location.hostname))return;
  // Respect previously saved opt-outs and browser privacy signals.
  try{if(localStorage.getItem('cheney-visit-choice-1')==='no')return;}catch{}
  if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return;
  function send(body){
    fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain'},body,
      credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
  }
  function section(url){
    if(url.origin!==location.origin)return '';
    const path=url.pathname.replace(/^\/cheney(?=\/)/,'');
    if(path==='/'||path==='/index.html')return 'home';
    if(path==='/books.html')return 'books';
    if(path==='/henan.html')return 'travels';
    if(/^\/interaction\/(?:letter|owner)(?:\.html)?\/?$/.test(path)||/^\/journey\/edit(?:\.html)?\/?$/.test(path))return '';
    const first=path.split('/')[1];
    return ['about','craft','figures','pastimes','works','writing','journey','travels','interaction'].includes(first)?first:'';
  }
  const dest=section(new URL(location.href));
  let from='';
  try{from=section(new URL(document.referrer));}catch{}
  const ua=navigator.userAgent;
  const device=/iPad|Tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua))||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'tablet':/Mobile|iPhone/i.test(ua)?'mobile':'desktop';
  send('open:'+device+(from&&dest&&from!==dest?':'+from+':'+dest:''));
  let visibleSince=document.hidden?null:performance.now();
  let sampled=false;
  function sample(){
    if(sampled||visibleSince===null)return;
    sampled=true;
    const seconds=(performance.now()-visibleSince)/1000;
    send(seconds<10?'stay:short':seconds<30?'stay:medium':seconds<60?'stay:long':'stay:minute');
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)sample();
    else if(visibleSince===null)visibleSince=performance.now();
  });
  window.addEventListener('pagehide',sample);
})();
