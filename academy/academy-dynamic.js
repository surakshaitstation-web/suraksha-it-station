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
back.addEventListener('click',()=>{
  let previous='';
  try{if(document.referrer){const ref=new URL(document.referrer);if(ref.origin===location.origin&&ref.pathname!==location.pathname)previous=ref.href}}catch(_){}
  if(previous&&history.length>1){history.back();return}
  location.href=location.pathname.replace(/index[.]html$/,'').replace(/[/]+$/,'')==='/academy'?'/' : '/academy/';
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

const progress=document.getElementById('suraksha-reading-progress');let ticking=false;
function updateScroll(){const max=document.documentElement.scrollHeight-window.innerHeight;progress.style.width=(max>0?Math.min(100,window.scrollY/max*100):0)+'%';top.classList.toggle('is-visible',window.scrollY>420);ticking=false}
window.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(updateScroll);ticking=true}},{passive:true});window.addEventListener('resize',updateScroll);updateScroll();
const targets=[...document.querySelectorAll('.hero,.section,.panel,.course,.unit,.learn-card,.card,.sector-folder,.library-tile,.aud,.contact,.quiz-top,.q')].filter(el=>!el.closest('[hidden]')&&getComputedStyle(el).display!=='none');
if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('dyn-in');io.unobserve(entry.target)}}),{threshold:.08,rootMargin:'0px 0px -35px 0px'});targets.forEach((el,i)=>{el.classList.add('dyn-reveal');el.style.transitionDelay=(Math.min(i%6,5)*45)+'ms';io.observe(el)})}
if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const cards=[...document.querySelectorAll('.course,.learn-card,.sector-folder,.library-tile,.card')];cards.forEach(el=>{el.classList.add('dyn-tilt');el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;el.style.setProperty('--dyn-rx',((.5-y)*3.2).toFixed(2)+'deg');el.style.setProperty('--dyn-ry',((x-.5)*3.2).toFixed(2)+'deg');el.style.setProperty('--dyn-lift','-3px')});el.addEventListener('pointerleave',()=>{el.style.setProperty('--dyn-rx','0deg');el.style.setProperty('--dyn-ry','0deg');el.style.setProperty('--dyn-lift','0px')})})}
})();