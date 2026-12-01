(() => {
  'use strict';
  // Fixtures are deliberately static. This view neither collects visits nor contacts a service.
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
  function mount(root) {
    root.className='workspace full';
    const pane=element('section');pane.className='analytics-panel full-panel';
    root.replaceChildren(pane);
    let preview=false,selectedSite='全部站点',selectedDevice='全部设备';
    const toolbar=element('div'), source=element('strong'), list=element('div'),filters=element('div');
    toolbar.className='analytics-banner';filters.className='analytics-filters';
    const switchMode=action('查看演示',()=>{preview=!preview;draw();});
    toolbar.append(source,switchMode);
    filters.append(picker('站点',['全部站点','主站','备用站'],v=>{selectedSite=v;draw();}),
      picker('设备',['全部设备','手机','电脑'],v=>{selectedDevice=v;draw();}));
    const heading=element('div');heading.className='analytics-row analytics-labels';
    for(const caption of ['出口 IP 网段','设备','访问时间'])heading.append(element('span',caption));
    pane.append(toolbar,filters,heading,list);
    function draw() {
      source.textContent=preview?'演示记录 · 虚构数据':'最近访问';
      switchMode.textContent=preview?'退出演示':'查看演示';
      filters.hidden=!preview;
      list.replaceChildren();
      if(!preview){list.append(element('p','真实访客统计尚未接入。'));return;}
      const rows=visits.filter(v=>(selectedSite==='全部站点'||v.site===selectedSite)&&(selectedDevice==='全部设备'||v.device===selectedDevice));
      if(!rows.length){list.append(element('p','当前筛选下没有演示记录。'));return;}
      for(const v of rows){
        const detail=element('details'),summary=element('summary');
        detail.className='analytics-record';detail.name='analytics-visit';
        summary.className='analytics-row';
        summary.append(element('strong',v.network),element('span',v.device),element('time',v.start));
        detail.append(summary);
        detail.addEventListener('toggle',()=>{
          if(!detail.open||detail.children.length>1)return;
          const info=element('div');info.className='analytics-detail';
          const pages=v.steps.filter(s=>s[2]==='进入页面').length;
          info.append(element('h3','访问详情'),element('p',v.site+' · '+v.source+' · 浏览 '+pages+' 页 · 前台停留 '+reading(v)+' 秒'));
          const timeline=element('ol');
          for(const [offset,page,what] of v.steps){const item=element('li');item.append(element('time',clock(v.start,offset)),element('span',page+' · '+what));timeline.append(item);}
          info.append(timeline);detail.append(info);
        });
        list.append(detail);
      }
    }
    draw();
  }
  window.CHENEY_ADMIN_ANALYTICS={mount};
})();
