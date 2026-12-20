/* SURAKSHA Academy shared dynamic experience */
(()=>{'use strict';
if(document.documentElement.dataset.surakshaDynamic==='ready')return;
document.documentElement.dataset.surakshaDynamic='ready';
const style=document.createElement('style');
style.textContent=`
#suraksha-reading-track{position:fixed;inset:0 0 auto;height:4px;z-index:99999;background:transparent;pointer-events:none}
#suraksha-reading-progress{height:100%;width:0;background:linear-gradient(90deg,#06b6d4,#6366f1,#ec4899,#f59e0b);box-shadow:0 0 12px rgba(99,102,241,.45);transition:width .08s linear}
#suraksha-top-button{position:fixed;right:20px;bottom:22px;z-index:9998;width:46px;height:46px;border:0;border-radius:16px;background:linear-gradient(135deg,#2563eb,#9333ea 55%,#ec4899);color:#fff;font-size:22px;font-weight:800;box-shadow:0 10px 28px rgba(79,70,229,.3);cursor:pointer;opacity:0;visibility:hidden;transform:translateY(12px);transition:opacity .25s,transform .25s,visibility .25s}
#suraksha-top-button.is-visible{opacity:1;visibility:visible;transform:translateY(0)}
#suraksha-top-button:focus-visible{outline:3px solid #f59e0b;outline-offset:3px}
.dyn-reveal{opacity:0;transform:translateY(18px);transition:opacity .55s ease,transform .55s cubic-bezier(.2,.7,.2,1)}
.dyn-reveal.dyn-in{opacity:1;transform:translateY(0)}
.dyn-tilt{transform:perspective(900px) rotateX(var(--dyn-rx,0deg)) rotateY(var(--dyn-ry,0deg)) translateY(var(--dyn-lift,0px));transform-style:preserve-3d;transition:transform .18s ease,box-shadow .2s ease;will-change:transform}
@media(hover:none),(prefers-reduced-motion:reduce){.dyn-reveal{opacity:1;transform:none;transition:none}.dyn-tilt{transform:none!important;transition:none;will-change:auto}}
@media(max-width:600px){#suraksha-top-button{right:14px;bottom:16px;width:42px;height:42px;border-radius:14px}}
`;
document.head.appendChild(style);
const track=document.createElement('div');track.id='suraksha-reading-track';track.setAttribute('aria-hidden','true');track.innerHTML='<div id="suraksha-reading-progress"></div>';document.body.appendChild(track);
const top=document.createElement('button');top.id='suraksha-top-button';top.type='button';top.setAttribute('aria-label','Back to top');top.title='Back to top';top.textContent='↑';top.addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));document.body.appendChild(top);
/* Prominent previous-page navigation across Academy pages */
const back=document.createElement('button');
back.id='suraksha-back-button';back.type='button';back.setAttribute('aria-label','Go back to the previous page');back.innerHTML='<span aria-hidden="true">←</span><span>BACK</span>';
back.setAttribute('aria-label','Back to Online Academy');
back.title='Back to Online Academy';
back.innerHTML='<span aria-hidden="true">←</span><span>BACK TO ACADEMY</span>';
back.addEventListener('click',()=>{
  const path=location.pathname.replace(/index[.]html$/,'').replace(/[/]+$/,'')||'/';
  if(path==='/academy'){location.href='/';return;}
  if(path.startsWith('/academy/')){location.href='/academy/';return;}
  if(history.length>1){history.back();return;}
  location.href='/academy/';
});
document.body.appendChild(back);
const backStyle=document.createElement('style');
backStyle.textContent=`
#suraksha-back-button{position:fixed;left:20px;bottom:22px;z-index:10000;display:inline-flex;align-items:center;justify-content:center;gap:10px;min-width:142px;min-height:54px;padding:12px 20px;border:2px solid rgba(255,255,255,.95);border-radius:16px;background:linear-gradient(115deg,#082f73 0%,#175bd6 48%,#7c2bd1 100%);color:#fff;font:900 15px/1 system-ui,-apple-system,Segoe UI,sans-serif;letter-spacing:1.3px;text-shadow:0 1px 2px #071b35;box-shadow:0 9px 26px rgba(10,35,95,.42),0 0 0 3px rgba(50,105,230,.16);cursor:pointer;transition:transform .18s ease,box-shadow .18s ease}
#suraksha-back-button span:first-child{font-size:27px;line-height:.8}
#suraksha-back-button:hover{transform:translateY(-3px);box-shadow:0 13px 30px rgba(10,35,95,.5),0 0 0 4px rgba(50,105,230,.2)}
#suraksha-back-button:focus-visible{outline:4px solid #fbbf24;outline-offset:4px}
@media(max-width:600px){#suraksha-back-button{left:12px;bottom:14px;min-width:126px;min-height:48px;padding:10px 15px;border-radius:14px;font-size:13px}}
@media(prefers-reduced-motion:reduce){#suraksha-back-button{transition:none}}
`;
document.head.appendChild(backStyle);
const navStyle=document.createElement('style');
navStyle.textContent=`
.site-header .site-dropdown{position:relative!important;z-index:1200!important}
.site-header nav.site-links>.site-dropdown.academy-dropdown{position:relative!important}
.site-header nav.site-links>.site-dropdown.academy-dropdown>.site-dropdown-panel{position:absolute!important;top:calc(100% + 12px)!important;left:0!important;right:auto!important;width:340px!important;min-width:340px!important;max-width:min(390px,calc(100vw - 32px))!important;height:auto!important;max-height:none!important;overflow:visible!important;overflow-y:visible!important;overscroll-behavior:auto!important;z-index:2147483000!important;padding:10px!important;gap:3px!important;box-sizing:border-box!important}
.site-header .site-dropdown-panel a{display:block!important;white-space:normal!important;line-height:1.32!important;padding:9px 12px!important;font-size:14px!important;border-radius:8px!important}
.site-header .site-dropdown-panel a:hover{background:rgba(35,116,210,.12)!important}
@media(max-height:650px){.site-header .site-dropdown-panel{max-height:calc(100vh - 125px)!important;overflow-y:auto!important}}
@media(max-width:980px){.site-header .site-dropdown-panel{min-width:min(310px,88vw)!important;max-width:92vw!important}}
.site-header .site-dropdown summary,.site-header .site-dropdown-trigger{cursor:pointer!important;min-height:38px!important}
.site-header .site-dropdown[open]>.site-dropdown-panel,.site-header .site-dropdown.is-open>.site-dropdown-panel{display:grid!important}
.site-header .site-dropdown-panel::-webkit-scrollbar{width:7px}
.site-header .site-dropdown-panel::-webkit-scrollbar-thumb{background:linear-gradient(#5146e5,#12b8c8);border-radius:10px}
@media(max-width:980px){.site-header .site-dropdown-panel{left:0!important;right:auto!important;max-width:min(92vw,360px)!important}}
`;
document.head.appendChild(navStyle);
const navPath=location.pathname.replace(/index[.]html$/,'').replace(/[/]+$/,'')||'/';
/* Ensure the shared mobile menu control exists on every Academy subpage. */
(()=>{
 const header=document.querySelector('.site-header');
 const inner=header?.querySelector('.site-header-inner');
 const nav=header?.querySelector('nav.site-links');
 if(!header||!inner||!nav||header.querySelector('.site-mobile-toggle'))return;
 const toggle=document.createElement('button');
 toggle.type='button';toggle.className='site-mobile-toggle';
 toggle.setAttribute('aria-label','Open navigation menu');toggle.setAttribute('aria-expanded','false');
 toggle.innerHTML='<span></span><span></span><span></span>';
 inner.appendChild(toggle);
 const close=()=>{nav.classList.remove('is-mobile-open');document.body.classList.remove('site-mobile-menu-open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation menu');};
 toggle.addEventListener('click',()=>{
   const open=!nav.classList.contains('is-mobile-open');
   nav.classList.toggle('is-mobile-open',open);
   document.body.classList.toggle('site-mobile-menu-open',open);
   toggle.setAttribute('aria-expanded',String(open));
   toggle.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');
   toggle.title=open?'Close menu':'Open menu';
 });
 nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 document.addEventListener('click',e=>{if(!header.contains(e.target))close()});
})();
document.querySelectorAll('.site-header .site-links>a').forEach(a=>{try{const target=new URL(a.href,location.origin).pathname.replace(/index[.]html$/,'').replace(/[/]+$/,'')||'/';if(target===navPath){a.classList.add('active');a.setAttribute('aria-current','page')}}catch(_){}});
document.querySelectorAll('.site-header .site-dropdown').forEach(menu=>{
  const summary=menu.querySelector(':scope > summary');
  const trigger=menu.querySelector(':scope > .site-dropdown-trigger');
  const panel=menu.querySelector(':scope > .site-dropdown-panel');
  if(trigger&&!trigger.dataset.surakshaBound){trigger.dataset.surakshaBound='1';trigger.addEventListener('click',e=>{e.preventDefault();const open=menu.classList.toggle('is-open');trigger.setAttribute('aria-expanded',String(open));if(panel)panel.style.display=open?'grid':'none'})}
  if(summary){summary.setAttribute('aria-haspopup','true');summary.addEventListener('click',()=>{document.querySelectorAll('.site-header .site-dropdown').forEach(other=>{if(other!==menu){other.removeAttribute('open');other.classList.remove('is-open');const b=other.querySelector(':scope > .site-dropdown-trigger');if(b){b.setAttribute('aria-expanded','false');const p=other.querySelector(':scope > .site-dropdown-panel');if(p)p.style.display=''}}})})}
});
document.addEventListener('click',e=>{if(e.target.closest('.site-header .site-dropdown'))return;document.querySelectorAll('.site-header .site-dropdown').forEach(menu=>{menu.removeAttribute('open');menu.classList.remove('is-open');const b=menu.querySelector(':scope > .site-dropdown-trigger');if(b){b.setAttribute('aria-expanded','false');const p=menu.querySelector(':scope > .site-dropdown-panel');if(p)p.style.display=''}})});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.site-header .site-dropdown').forEach(menu=>{menu.removeAttribute('open');menu.classList.remove('is-open');const b=menu.querySelector(':scope > .site-dropdown-trigger');if(b){b.setAttribute('aria-expanded','false');const p=menu.querySelector(':scope > .site-dropdown-panel');if(p)p.style.display=''}})});

/* Academy-wide high-visibility controls: links, buttons and search fields */
const controlsStyle=document.createElement('style');
controlsStyle.textContent=`
body a:not(.site-brand):not([aria-label*="logo" i]){font-weight:850!important;text-decoration-thickness:2px;text-underline-offset:3px}
body a:not(.site-brand):not([aria-label*="logo" i]):hover{filter:brightness(1.08);text-decoration:underline!important;text-decoration-thickness:2px}
body button,body input[type="button"],body input[type="submit"],body input[type="reset"],body [role="button"]{font-weight:900!important;letter-spacing:.15px}
body button:not(#suraksha-back-button):not(#suraksha-top-button),body input[type="button"],body input[type="submit"],body input[type="reset"]{box-shadow:0 5px 14px rgba(21,75,145,.18)}
body button:focus-visible,body a:focus-visible,body input:focus-visible,body select:focus-visible,body textarea:focus-visible{outline:3px solid #f59e0b!important;outline-offset:3px!important}
body input[type="search"],body input[id*="search" i],body input[name*="search" i],body .search input,body .search-box input,body [class*="search"] input{min-height:48px!important;border:2px solid #2563eb!important;border-radius:12px!important;background:linear-gradient(135deg,#fff,#eff6ff)!important;color:#102a50!important;font-weight:750!important;box-shadow:0 5px 18px rgba(37,99,235,.12)!important}
body input[type="search"]::placeholder,body input[id*="search" i]::placeholder,body input[name*="search" i]::placeholder,body .search input::placeholder,body .search-box input::placeholder,body [class*="search"] input::placeholder{color:#526783!important;font-weight:700!important;opacity:1}
body input[type="search"]:focus,body input[id*="search" i]:focus,body input[name*="search" i]:focus,body .search input:focus,body .search-box input:focus,body [class*="search"] input:focus{border-color:#7c3aed!important;box-shadow:0 0 0 4px rgba(124,58,237,.16),0 8px 22px rgba(37,99,235,.16)!important}
`;
document.head.appendChild(controlsStyle);


const visualStyle=document.createElement('style');
visualStyle.textContent=`
/* SURAKSHA Academy unified vibrant box language */
body .card,body .course,body .learn-card,body .sector-folder,body .library-tile,body .step,body .panel,body .resource-card,body .feature-card,body .info-card,body .unit-card,body .media-card{
 position:relative;isolation:isolate;overflow:hidden;border:1px solid rgba(255,255,255,.96)!important;border-radius:22px!important;
 background:linear-gradient(145deg,#fff 0%,#f0efff 100%)!important;
 box-shadow:inset 0 1px 2px #fff,0 5px 0 #c9c5ed,0 14px 30px rgba(31,35,95,.13)!important;
 transition:transform .25s ease,box-shadow .25s ease,filter .25s ease!important
}
body .card:nth-child(3n+2),body .course:nth-child(3n+2),body .learn-card:nth-child(3n+2),body .sector-folder:nth-child(3n+2),body .library-tile:nth-child(3n+2),body .step:nth-child(3n+2),body .panel:nth-child(3n+2),body .resource-card:nth-child(3n+2),body .feature-card:nth-child(3n+2),body .info-card:nth-child(3n+2),body .unit-card:nth-child(3n+2),body .media-card:nth-child(3n+2){background:linear-gradient(145deg,#fff 0%,#e8fbff 100%)!important;box-shadow:inset 0 1px 2px #fff,0 5px 0 #b9e6ed,0 14px 30px rgba(15,74,101,.12)!important}
body .card:nth-child(3n),body .course:nth-child(3n),body .learn-card:nth-child(3n),body .sector-folder:nth-child(3n),body .library-tile:nth-child(3n),body .step:nth-child(3n),body .panel:nth-child(3n),body .resource-card:nth-child(3n),body .feature-card:nth-child(3n),body .info-card:nth-child(3n),body .unit-card:nth-child(3n),body .media-card:nth-child(3n){background:linear-gradient(145deg,#fff 0%,#fff0eb 100%)!important;box-shadow:inset 0 1px 2px #fff,0 5px 0 #f0c9c0,0 14px 30px rgba(101,48,67,.12)!important}
body .card:before,body .course:before,body .learn-card:before,body .sector-folder:before,body .library-tile:before,body .step:before,body .panel:before,body .resource-card:before,body .feature-card:before,body .info-card:before,body .unit-card:before,body .media-card:before{content:"";position:absolute;z-index:2;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,#5146e5,#12b8c8,#ff7b68,#f7bd52);pointer-events:none}
body .card:nth-child(3n+2):before,body .course:nth-child(3n+2):before,body .learn-card:nth-child(3n+2):before,body .sector-folder:nth-child(3n+2):before,body .library-tile:nth-child(3n+2):before,body .step:nth-child(3n+2):before{background:linear-gradient(90deg,#12b8c8,#3979e8,#8b6df0)}
body .card:nth-child(3n):before,body .course:nth-child(3n):before,body .learn-card:nth-child(3n):before,body .sector-folder:nth-child(3n):before,body .library-tile:nth-child(3n):before,body .step:nth-child(3n):before{background:linear-gradient(90deg,#ff7b68,#f7bd52,#b45bc2)}
body .card:hover,body .course:hover,body .learn-card:hover,body .sector-folder:hover,body .library-tile:hover,body .step:hover,body .panel:hover,body .resource-card:hover,body .feature-card:hover,body .info-card:hover,body .unit-card:hover,body .media-card:hover{transform:translateY(-6px);filter:saturate(1.07);box-shadow:inset 0 1px 2px #fff,0 8px 0 #bcb8e7,0 22px 38px rgba(31,35,95,.19)!important}
/* Admissions, career and sector-specific panels use the same palette. */
body .admission-card,body .school-card,body .college-card,body .postgraduate-card,body .job-platform,body .admission-steps,body .discovery-panel,body .finder-panel,body .job-search-panel,body .qp-form-panel{
 position:relative;isolation:isolate;border:1px solid rgba(255,255,255,.96)!important;border-radius:22px!important;
 background:linear-gradient(145deg,#fff 0%,#f0efff 100%)!important;
 box-shadow:inset 0 1px 2px #fff,0 5px 0 #c9c5ed,0 14px 30px rgba(31,35,95,.13)!important;
 transition:transform .25s ease,box-shadow .25s ease!important
}
body .admission-card:nth-child(3n+2),body .school-card:nth-child(3n+2),body .college-card:nth-child(3n+2),body .postgraduate-card:nth-child(3n+2),body .job-platform:nth-child(3n+2){background:linear-gradient(145deg,#fff 0%,#e8fbff 100%)!important;box-shadow:inset 0 1px 2px #fff,0 5px 0 #b9e6ed,0 14px 30px rgba(15,74,101,.12)!important}
body .admission-card:nth-child(3n),body .school-card:nth-child(3n),body .college-card:nth-child(3n),body .postgraduate-card:nth-child(3n),body .job-platform:nth-child(3n){background:linear-gradient(145deg,#fff 0%,#fff0eb 100%)!important;box-shadow:inset 0 1px 2px #fff,0 5px 0 #f0c9c0,0 14px 30px rgba(101,48,67,.12)!important}
body .admission-card:before,body .school-card:before,body .college-card:before,body .postgraduate-card:before,body .job-platform:before{content:"";position:absolute;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,#5146e5,#12b8c8,#ff7b68,#f7bd52)}
body .admission-card:hover,body .school-card:hover,body .college-card:hover,body .postgraduate-card:hover,body .job-platform:hover{transform:translateY(-6px);box-shadow:inset 0 1px 2px #fff,0 8px 0 #bcb8e7,0 22px 38px rgba(31,35,95,.19)!important}
body .card h2,body .card h3,body .course h2,body .course h3,body .learn-card h2,body .learn-card h3,body .sector-folder strong{color:#102b50}
body .card p,body .course p,body .learn-card p,body .step p{color:#4b607c}
@media(prefers-reduced-motion:reduce){body .card,body .course,body .learn-card,body .sector-folder,body .library-tile,body .step,body .panel,body .resource-card,body .feature-card,body .info-card,body .unit-card,body .media-card{transition:none!important}}
`;
document.head.appendChild(visualStyle);

const progress=document.getElementById('suraksha-reading-progress');let ticking=false;
function updateScroll(){const max=document.documentElement.scrollHeight-window.innerHeight;progress.style.width=(max>0?Math.min(100,window.scrollY/max*100):0)+'%';top.classList.toggle('is-visible',window.scrollY>420);ticking=false}
window.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(updateScroll);ticking=true}},{passive:true});window.addEventListener('resize',updateScroll);updateScroll();
const targets=[...document.querySelectorAll('.hero,.section,.panel,.course,.unit,.learn-card,.card,.sector-folder,.library-tile,.aud,.contact,.quiz-top,.q')].filter(el=>!el.closest('[hidden]')&&getComputedStyle(el).display!=='none');
if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('dyn-in');io.unobserve(entry.target)}}),{threshold:.08,rootMargin:'0px 0px -35px 0px'});targets.forEach((el,i)=>{el.classList.add('dyn-reveal');el.style.transitionDelay=(Math.min(i%6,5)*45)+'ms';io.observe(el)})}
if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const cards=[...document.querySelectorAll('.course,.learn-card,.sector-folder,.library-tile,.card')];cards.forEach(el=>{el.classList.add('dyn-tilt');el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;el.style.setProperty('--dyn-rx',((.5-y)*3.2).toFixed(2)+'deg');el.style.setProperty('--dyn-ry',((x-.5)*3.2).toFixed(2)+'deg');el.style.setProperty('--dyn-lift','-3px')});el.addEventListener('pointerleave',()=>{el.style.setProperty('--dyn-rx','0deg');el.style.setProperty('--dyn-ry','0deg');el.style.setProperty('--dyn-lift','0px')})})}
})();