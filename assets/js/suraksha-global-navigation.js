(()=>{if(window.__surakshaUnifiedDropdownsV1)return;window.__surakshaUnifiedDropdownsV1=true;
 const menus=()=>Array.from(document.querySelectorAll('.site-header .site-dropdown'));
 function close(menu){if(!menu)return;menu.removeAttribute('open');menu.classList.remove('is-open');const s=menu.querySelector(':scope>summary,:scope>.site-dropdown-trigger');if(s)s.setAttribute('aria-expanded','false')}
 function closeOthers(keep){menus().forEach(m=>{if(m!==keep)close(m)})}
 document.addEventListener('click',e=>{
  const summary=e.target.closest('.site-header .site-dropdown>summary,.site-header .site-dropdown>.site-dropdown-trigger');
  if(summary){const menu=summary.parentElement;setTimeout(()=>{if(menu.hasAttribute('open'))closeOthers(menu);},0);return}
  const link=e.target.closest('.site-header .site-dropdown-panel a');
  if(link){closeOthers(null);menus().forEach(close);return}
  if(!e.target.closest('.site-header .site-dropdown'))menus().forEach(close);
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menus().forEach(close)});
 document.addEventListener('toggle',e=>{const menu=e.target;if(menu.matches?.('.site-header .site-dropdown')&&menu.open)closeOthers(menu)},true);
})();