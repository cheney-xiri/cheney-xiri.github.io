'use strict';
const book=require('../data/future-letter.json');
const summer=require('../data/unsent-summer.json');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arrow='<span aria-hidden="true">↗</span>';

module.exports=function renderWorksHome(home){
const version='20261016-14';
const homeBooks=[
 {id:'unsent-summer',...summer,meta:'故事仍在书写'},
 {id:'future-letter',title:book.title,titleLines:['最后一封','来自未来的信'],genre:book.genre,cover:book.cover,coverAlt:'《最后一封来自未来的信》封面：蓝帘窗光、夜空与一封信',summary:'2098 年，数字生命林晚带着记忆苏醒，却开始追问自己的来处。一场关于爱、自由与身份的故事，由此展开。',tags:['数字生命','记忆与身份'],meta:book.chapterCount+' 章 · 长篇故事'}
];
const homeWorks=[
 ...homeBooks.map(p=>({...p,kind:'book',label:p.genre,shortSummary:p.id==='future-letter'?'关于数字生命、记忆与身份的长篇科幻故事。':'写给青春与暗恋的故事，仍在书写中。'})),
 ...require('../data/science-works.json').map(p=>({...p,kind:'digital',titleLines:[p.title],label:p.category,shortSummary:p.summary}))
];
const flows = require('../data/digital-works.json');
const flowLinks = flows.map(p => `<a class="work-flow-link" href="works/${esc(p.id)}/index.html"><img src="${esc(p.cover)}" width="100" height="66" alt="" loading="lazy"><span><b>${esc(p.displayTitle)}</b><small>${esc(p.title)}</small></span><i aria-hidden="true">↗</i></a>`).join('');
const flowShelf = `<nav class="work-flow-shelf" data-work-flows aria-label="图像创作流程">${flowLinks}</nav>`;
const homeSection=`<section class="juan" id="works" data-layout="compact" aria-labelledby="works-title"><div class="wrap"><div class="juan-head reveal"><h2 class="juan-title" id="works-title">作品</h2><p class="juan-poem">写下故事，也把好奇做成作品</p></div><div class="works-grid">${homeWorks.map(p=>`<article class="works-entry works-entry-${p.kind}"><a class="works-thumb" href="works/${p.id}/index.html?v=${version}" aria-label="查看${esc(p.title)}"><img src="${p.cover}" alt="${esc(p.coverAlt)}" width="${p.kind==='book'?1024:1536}" height="${p.kind==='book'?1536:1024}" loading="lazy"></a><div class="works-entry-meta"><span>${esc(p.label)}</span>${p.status?`<span class="novel-status">${p.status}</span>`:''}</div><h3><a href="works/${p.id}/index.html?v=${version}">${p.titleLines.map(esc).join('<br>')}</a></h3><p class="works-entry-summary">${esc(p.shortSummary)}</p><a class="works-entry-link" href="works/${p.id}/index.html?v=${version}">查看详情 ${arrow}</a></article>`).join('')}</div>${flowShelf}<a href="works/archive.html" class="works-entry-link" data-all-works>全部作品 ↗</a></div></section>`;
if(!/<section class="juan" id="works"/.test(home))throw Error('Works section missing');
const worksTag=home.match(/<section class="juan" id="works"[^>]*>/)[0];
home=home.replace(/<section class="juan" id="works"[\s\S]*?<\/section>/,()=>homeSection.replace(/^<section[^>]*>/,worksTag));
const catalogStyle='<style id="works-catalog-layout">#works [data-all-works]{width:max-content;max-width:100%;margin:1rem auto 0;padding:.3rem .6rem;border:0;border-bottom:1px solid currentColor}#works .works-thumb img[src$="element-chronicle.jpg"],#works .works-thumb img[src$="solar-atlas.jpg"]{object-fit:contain}</style>';
if(!home.includes('id="works-catalog-layout"'))home=home.replace('</head>',catalogStyle+'\n</head>');

const shelfCss='<link rel="stylesheet" href="/assets/work-flow-shelf.css?v=20261207">';
if(!home.includes('/assets/work-flow-shelf.css'))home=home.replace('</head>',shelfCss+'\n</head>');
return home;
};
