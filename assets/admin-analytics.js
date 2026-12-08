(() => {
  'use strict';
  // Sample visits stay separate from the authenticated feed.
  const visits = [
    { site: '主站', device: '手机', source: '来源未提供', network: '203.0.113.0/24', start: '20:41:00',
      steps: [[0,'首页','进入页面'],[12,'首页','浏览志趣章节'],[20,'摩托车联赛','进入页面'],[35,'摩托车联赛','展开马奎斯目录'],[42,'摩托车联赛','打开经典分站'],[70,'摩托车联赛','页面转入后台']] },
    { site: '备用站', device: '电脑', source: '搜索引擎', network: '198.51.100.0/24', start: '19:08:00',
      steps: [[0,'围棋定式','进入页面'],[16,'围棋定式','选择一间低夹'],[58,'围棋定式','逐手读到第八手'],[82,'围棋定式','页面转入后台']] },
    { site: '主站', device: '电脑', source: '来源未提供', network: '192.0.2.0/24', start: '17:22:00',
      steps: [[0,'首页','进入页面'],[8,'足迹','进入页面'],[21,'足迹','展开城市相册'],[36,'足迹','放大照片'],[52,'足迹','页面转入后台']] }
  ];
  const element = (tag,text) => {const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  function action(text,fn) {
    const b=element('button',text);b.type='button';b.onclick=fn;return b;
  }
  function picker(label,values,change) {
    const wrap=element('label',label), select=element('select');
    for(const value of values)select.add(new Option(value,value));
    select.onchange=()=>change(select.value);wrap.append(select);return wrap;
  }
  function clock(start,offset) {
    const [h,m,s]=start.split(':').map(Number), seconds=h*3600+m*60+s+offset;
    return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  }
  function reading(visit) {return visit.steps[visit.steps.length-1][0];}
  const dateTime=(ms)=>new Date(ms).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
  let subscription;
  function mount(root) {
    subscription?.abort();subscription=new AbortController();
    const service=window.CHENEY_INTERACTION_SERVICE;
    let live=[],counts=[],loaded=false,busy=false,problem='',generation=0,lastSync=0,snapshot='';
    const lifecycle=subscription;
    root.className='workspace full';
    const pane=element('section');pane.className='analytics-panel full-panel';
    root.replaceChildren(pane);
    let preview=false,selectedSite='全部站点',selectedDevice='全部设备';
    const toolbar=element('div'), source=element('strong'), list=element('div'),filters=element('div'),summary=element('section');
    toolbar.className='analytics-banner';filters.className='analytics-filters';
    const switchMode=action('查看演示',()=>{preview=!preview;draw();if(!preview)autoSync();});
    const refresh=action('立即同步',()=>load()), sync=element('span');
    sync.className='analytics-sync';toolbar.append(source,sync,refresh,switchMode);
    filters.append(picker('站点',['全部站点','主站','备用站'],v=>{selectedSite=v;draw();}),
      picker('设备',['全部设备','手机','平板','电脑'],v=>{selectedDevice=v;draw();}));
    const heading=element('div');heading.className='analytics-row analytics-labels';
    for(const caption of ['出口 IP 网段','设备','访问时间'])heading.append(element('span',caption));
    pane.append(toolbar,summary,filters,heading,list);
    async function load(){
      if(busy||preview||!service?.authenticated||!pane.isConnected)return;
      const ticket=++generation;busy=true;refresh.disabled=true;if(!loaded)draw();
      try{const data=await service.request('/api/admin/visits',{admin:true});
        if(ticket!==generation||!pane.isConnected)return;
        if(!Array.isArray(data.counts)||!Array.isArray(data.visits))throw new Error('统计服务返回的数据不完整，请稍后同步。');
        const next=JSON.stringify([data.counts,data.visits]);lastSync=Date.now();problem='';
        if(loaded&&snapshot===next)return;
        snapshot=next;counts=data.counts;
        live=data.visits.map(v=>({...v,start:dateTime(v.start),seconds:v.views.reduce((n,p)=>n+p.seconds,0),
          steps:v.views.flatMap(p=>p.events.map(([offset,kind])=>[p.start+offset*1000,p.page,kind])).sort((a,b)=>a[0]-b[0])}));loaded=true;draw();
      }catch(e){if(ticket===generation){problem=e.message;}}
      finally{if(ticket===generation&&pane.isConnected){busy=false;if(!loaded)draw();else syncStatus();}}
    }
    window.addEventListener('cheney-inbox-locked',()=>{generation++;live=[];counts=[];snapshot='';lastSync=0;problem='';busy=false;loaded=false;if(pane.isConnected)draw();},{signal:subscription.signal});
    function autoSync(){
      if(!pane.isConnected){lifecycle.abort();return;}
      if(!document.hidden&&!preview&&service?.authenticated)load();
    }
    const timer=setInterval(autoSync,30000);
    lifecycle.signal.addEventListener('abort',()=>clearInterval(timer),{once:true});
    for(const event of ['focus','online','pageshow'])window.addEventListener(event,autoSync,{signal:lifecycle.signal});
    document.addEventListener('visibilitychange',autoSync,{signal:lifecycle.signal});
    function syncStatus(){
      sync.hidden=preview||!service?.authenticated;
      sync.textContent=(problem?'同步失败 · '+problem+'　':'')+(lastSync?'上次同步 '+dateTime(lastSync)+'（北京时间）':'');
      refresh.disabled=busy;
    }
    function draw() {
      const reportOpen=summary.querySelector('details')?.open;
      const opened=list.querySelector('details[open]')?.dataset.key;
      syncStatus();
      source.textContent=preview?'演示记录 · 虚构数据':'最近访问';
      switchMode.textContent=preview?'退出演示':'查看演示';
      filters.hidden=heading.hidden=!preview&&(!loaded||!live.length);refresh.hidden=preview||!service?.authenticated;refresh.disabled=busy;
      summary.hidden=preview||!loaded||!service?.authenticated||!counts.length;
      summary.replaceChildren();
      if(!summary.hidden){
        summary.append(element('h2','今日浏览量 · '+counts.reduce((total,row)=>total+row.count,0)+' 次'),element('p',counts.map(row=>row.site+' '+row.count+' 次').join('　')));
        const report=element('details');report.className='analytics-record';report.open=!!reportOpen;
        report.append(element('summary','查看设备、停留时长和页面流向'));
        for(const row of counts){
          report.append(element('h3',row.site));
          for(const [label,items,empty] of [
            ['设备类别',row.devices,'暂无设备样本'],
            ['首次转入后台前的停留',row.stays,'暂无停留样本'],
            ['常见页面流向',row.movements,'暂无达到 5 次的站内流向']
          ]){
            const shown=(items||[]).filter(item=>item.count>0);
            report.append(element('p',label+' · '+(shown.length?shown.map(item=>item.label+' '+item.count+' 次').join('　'):empty)));
          }
        }
        summary.append(report);
      }
      list.replaceChildren();
      if(!preview&&!service?.authenticated){
        const form=element('form'),label=element('label','验证站主身份'),input=element('input'),button=element('button','解锁访问记录');
        input.type='password';input.autocomplete='current-password';input.required=true;button.type='submit';label.append(input);
        form.append(label,button,element('p',problem||'使用互动服务的私人信箱密码，只在本次后台会话中验证。'));
        form.onsubmit=async e=>{e.preventDefault();button.disabled=true;try{await service.login(input.value);input.value='';if(pane.isConnected)await load();}catch(err){problem=err.message;draw();}};
        list.append(form);return;
      }
      if(!preview&&!loaded){list.append(element('p',busy?'正在读取访问记录…':problem||'请点击刷新读取。'));return;}
      if(!preview&&!live.length)return;
      const rows=(preview?visits:live).filter(v=>(selectedSite==='全部站点'||v.site===selectedSite)&&(selectedDevice==='全部设备'||v.device===selectedDevice));
      if(!rows.length){list.append(element('p',preview?'当前筛选下没有演示记录。':'当前条件下暂无历史访问明细。'));return;}
      for(const v of rows){
        const detail=element('details'),summary=element('summary');
        detail.className='analytics-record';detail.name='analytics-visit';detail.dataset.key=[v.site,v.network,v.start].join('|');
        summary.className='analytics-row';
        summary.append(element('strong',v.network),element('span',v.device),element('time',v.start));
        detail.append(summary);
        detail.addEventListener('toggle',()=>{
          if(!detail.open||detail.children.length>1)return;
          const info=element('div');info.className='analytics-detail';
          const pages=v.steps.filter(s=>s[2]==='进入页面').length;
          info.append(element('h3','访问详情'),element('p',v.site+' · '+v.source+' · 浏览 '+(preview?pages:v.views.length)+' 页 · 前台停留 '+(preview?reading(v):v.seconds)+' 秒'));
          const timeline=element('ol');
          for(const [offset,page,what] of v.steps){const item=element('li');item.append(element('time',preview?clock(v.start,offset):dateTime(offset)),element('span',page+' · '+what));timeline.append(item);}
          info.append(timeline);detail.append(info);
        });
        list.append(detail);if(opened===detail.dataset.key)detail.open=true;
      }
    }
    if(service?.authenticated)load();else draw();
  }
  window.CHENEY_ADMIN_ANALYTICS={mount};
})();
