/* Interactive navigation and live resource search for SURAKSHA Academy pathways */
(()=>{'use strict';
const tabs=[...document.querySelectorAll('.tabs a[href^="#"]')];
const sections=tabs.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
function activate(id){tabs.forEach(a=>{const on=a.getAttribute('href')==='#'+id;a.classList.toggle('is-active',on);if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}
tabs.forEach(a=>a.addEventListener('click',()=>activate(a.getAttribute('href').slice(1))));
if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)activate(e.target.id)}),{rootMargin:'-22% 0px -68% 0px',threshold:0});sections.forEach(s=>io.observe(s))}
const nav=document.querySelector('.tabs');
if(nav&&!document.getElementById('pathway-tools')){const tools=document.createElement('div');tools.id='pathway-tools';tools.innerHTML='<div class="wrap"><label for="pathway-search">Find a resource</label><input id="pathway-search" type="search" placeholder="Search notes, topics, e-books, worksheets…"><span id="pathway-count" aria-live="polite">Showing all resources</span></div>';nav.insertAdjacentElement('afterend',tools)}
const search=document.getElementById('pathway-search'),count=document.getElementById('pathway-count');
function filter(){if(!search)return;const q=search.value.trim().toLowerCase();const items=[...document.querySelectorAll('main .resource,main .card')];let shown=0;items.forEach(el=>{const hit=!q||el.textContent.toLowerCase().includes(q);el.style.display=hit?'':'none';if(hit)shown++});if(count)count.textContent=q?shown+' matching item'+(shown===1?'':'s'):items.length+' learning items available'}
search?.addEventListener('input',filter);
const host=document.querySelector('main');if(host&&'MutationObserver'in window)new MutationObserver(()=>{if(search?.value)filter()}).observe(host,{childList:true,subtree:true});
})();
