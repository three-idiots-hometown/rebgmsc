(function(){
"use strict";
var $=function(s,c){return (c||document).querySelector(s)},$$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
/* theme (persisted) */
try{if(localStorage.getItem('rebmsc-theme')==='dark')document.body.classList.add('dark');}catch(e){}
function toggleTheme(){document.body.classList.toggle('dark');try{localStorage.setItem('rebmsc-theme',document.body.classList.contains('dark')?'dark':'light');}catch(e){}}
var tb=$('#themeBtn');if(tb)tb.addEventListener('click',toggleTheme);
var dtb=$('#drawerThemeBtn');if(dtb)dtb.addEventListener('click',toggleTheme);
/* drawer (fixed) */
var btn=$('#menuBtn'),drawer=$('#megaDrawer'),backdrop=$('#drawerBackdrop'),close=$('#drawerClose'),dsearch=$('#drawerSearch');
function setOpen(open){if(!drawer)return;drawer.classList.toggle('open',open);if(backdrop)backdrop.classList.toggle('show',open);document.body.classList.toggle('drawer-open',open);if(btn)btn.setAttribute('aria-expanded',String(open));drawer.setAttribute('aria-hidden',String(!open));if(backdrop)backdrop.setAttribute('aria-hidden',String(!open));}
if(btn&&drawer){btn.addEventListener('click',function(){setOpen(!drawer.classList.contains('open'));});}
if(close)close.addEventListener('click',function(){setOpen(false);});
if(backdrop)backdrop.addEventListener('click',function(){setOpen(false);});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){setOpen(false);var lb=$('#lightbox');if(lb)lb.classList.remove('open');var sp=$('#smartPanel');if(sp)sp.classList.remove('open');}});
if(dsearch&&drawer){dsearch.addEventListener('input',function(){var q=dsearch.value.trim().toLocaleLowerCase();$$('.drawer-group',drawer).forEach(function(g){var v=0;$$('a',g).forEach(function(a){var m=a.textContent.toLocaleLowerCase().indexOf(q)>-1;a.hidden=!m;if(m)v++;});g.hidden=v===0;});});}
/* progress + back to top */
var topBtn=$('#toTop'),progress=$('#progress'),ticking=false;
function onScroll(){var max=document.documentElement.scrollHeight-innerHeight;if(progress)progress.style.width=(max>0?scrollY/max*100:0)+'%';if(topBtn)topBtn.classList.toggle('show',scrollY>500);ticking=false;}
window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(onScroll);}},{passive:true});onScroll();
if(topBtn)topBtn.addEventListener('click',function(){scrollTo({top:0,behavior:'smooth'});});
/* reveal animation (lightweight) */
var els=$$('.section-head,.facility-card,.service-card,.portal-card,.notice-card,.resource-card,.contact-card,.person-card,.official-service,.gallery figure,.stat');
els.forEach(function(el){el.classList.add('reveal');});
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px'});els.forEach(function(el){io.observe(el);});}
else els.forEach(function(el){el.classList.add('in');});
/* smart center */
var so=$('#smartOpen'),sp=$('#smartPanel'),ss=$('#smartSearch'),sr=$('#smartResults');
var PAGES=window.REBMSC_PAGES||[];
function renderSmart(q){if(!sr)return;var list=PAGES.filter(function(p){return !q||p[0].toLocaleLowerCase().indexOf(q)>-1;});sr.innerHTML=list.map(function(p){return '<a href="'+p[1]+'">'+p[0]+'</a>';}).join('')||'<p>কিছু পাওয়া যায়নি</p>';}
if(so&&sp){so.addEventListener('click',function(){sp.classList.toggle('open');renderSmart('');if(ss&&sp.classList.contains('open'))ss.focus();});}
if(ss)ss.addEventListener('input',function(){renderSmart(ss.value.trim().toLocaleLowerCase());});
document.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(sp){sp.classList.add('open');renderSmart('');if(ss)ss.focus();}}});
var scale=1;try{scale=parseFloat(localStorage.getItem('rebmsc-scale')||'1')||1;}catch(e){}
function applyScale(){document.documentElement.style.setProperty('--reader-scale',scale);}
applyScale();
$$('[data-smart]').forEach(function(b){b.addEventListener('click',function(){var a=b.dataset.smart;
 if(a==='bigger')scale=Math.min(1.3,scale+0.1);else if(a==='smaller')scale=Math.max(0.85,scale-0.1);
 else if(a==='normal')scale=1;else if(a==='contrast')document.body.classList.toggle('contrast');
 else if(a==='print')window.print();else if(a==='copy'){if(navigator.clipboard)navigator.clipboard.writeText('01309134670');b.textContent='কপি হয়েছে ✓';}
 applyScale();try{localStorage.setItem('rebmsc-scale',String(scale));}catch(e){}});});
/* notice search + category filter */
var ns=$('#noticeSearch');
function filterNotices(){var q=ns?ns.value.trim().toLocaleLowerCase():'';
 var active=$('.notice-filters button.active');var cat=active?active.dataset.cat:'';
 $$('.notice-card').forEach(function(c){var t=(c.dataset.title||c.textContent).toLocaleLowerCase();
  var okT=!q||t.indexOf(q)>-1;var okC=!cat||(c.dataset.cat||'').indexOf(cat)>-1;
  c.style.display=(okT&&okC)?'':'none';});}
if(ns)ns.addEventListener('input',filterNotices);
$$('.notice-filters button').forEach(function(b){b.addEventListener('click',function(){$$('.notice-filters button').forEach(function(x){x.classList.remove('active');});b.classList.add('active');filterNotices();});});
/* gallery lightbox */
var lb=$('#lightbox'),lbImg=$('#lightboxImg');
$$('.gallery img').forEach(function(img){img.addEventListener('click',function(){if(lb&&lbImg){lbImg.src=img.src;lb.classList.add('open');}});});
if(lb)lb.addEventListener('click',function(){lb.classList.remove('open');});
})();
