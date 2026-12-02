(() => {
  'use strict';
  const endpoint=document.currentScript?.dataset.endpoint;
  if(!endpoint||window.top!==window||!['cheney-xiri.github.io','cheney-xiri.pages.dev'].includes(location.hostname))return;
  // Respect a previously saved choice even though this version only counts page loads.
  try{if(localStorage.getItem('cheney-visit-choice-1')==='no')return;}catch{}
  if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return;
  fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain'},body:'count',
    credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
})();
