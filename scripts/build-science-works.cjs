'use strict';
const fs = require('node:fs');
const path = require('node:path');
const projects = require('../data/science-works.json');
const root = path.resolve(__dirname, '..');
const escape = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function buildScienceWorks() {
  for (const project of projects) {
    const p = Object.fromEntries(Object.entries(project).filter(([,v]) => typeof v === 'string').map(([k,v]) => [k,escape(v)]));
    const notes = project.notes.map(([heading,body]) => `<div><dt>${escape(heading)}</dt><dd>${escape(body)}</dd></div>`).join('\n');
    const folder = path.join(root, 'works', p.id);
    fs.mkdirSync(folder, { recursive:true });
    fs.writeFileSync(path.join(folder,'index.html'), `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#e9e6d8">
<title>${p.title} · 作品 · Cheney</title><meta name="description" content="${p.summary}">
<link rel="stylesheet" href="../../assets/science-works.css"></head>
<body class="${p.id}"><a class="skip" href="#main">跳到正文</a>
<header class="bar"><a href="../../index.html#works"><b>Cheney</b> / 作品</a><a href="../archive.html">全部作品</a></header>
<main id="main"><section class="plate"><div class="copy digital-hero-copy"><p class="category">${p.category}</p>
<h1>${p.title}</h1><p class="digital-intro">${p.summary}</p>
<a class="enter" href="${p.url}">${p.action} <span aria-hidden="true">↗</span></a></div>
<figure><img data-entry-cover src="../../${p.cover}" width="1440" height="1000" alt="${p.coverAlt}" fetchpriority="high"><figcaption>${p.caption}</figcaption></figure></section>
<section class="guide"><header><h2>${p.guide}</h2><p>${p.intro}</p></header><dl>${notes}</dl></section></main>
<footer><a href="../../index.html#works">← 回到主页作品</a><span>Cheney</span></footer></body></html>\n`);
  }
}
module.exports = buildScienceWorks;
if (require.main === module) buildScienceWorks();
