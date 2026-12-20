(()=>{if(window.__surakshaUnifiedDropdownsV2)return;window.__surakshaUnifiedDropdownsV2=true;
 const menus=()=>Array.from(document.querySelectorAll('.site-header .site-dropdown'));
 function setExpanded(menu,value){const trigger=menu?.querySelector(':scope>summary,:scope>.site-dropdown-trigger');if(trigger)trigger.setAttribute('aria-expanded',String(value))}
 function close(menu){if(!menu)return;menu.removeAttribute('open');menu.classList.remove('is-open');setExpanded(menu,false)}
 function closeOthers(keep){menus().forEach(m=>{if(m!==keep)close(m)})}
 document.addEventListener('click',e=>{
  const summary=e.target.closest('.site-header .site-dropdown>summary,.site-header .site-dropdown>.site-dropdown-trigger');
  if(summary){const menu=summary.parentElement;setTimeout(()=>{const opened=menu.hasAttribute('open');setExpanded(menu,opened);if(opened)closeOthers(menu)},0);return}
  const link=e.target.closest('.site-header .site-dropdown-panel a');
  if(link){menus().forEach(close);return}
  if(!e.target.closest('.site-header .site-dropdown'))menus().forEach(close);
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menus().forEach(close)});
 document.addEventListener('toggle',e=>{const menu=e.target;if(menu.matches?.('.site-header .site-dropdown')){setExpanded(menu,menu.open);if(menu.open)closeOthers(menu)}},true);
})();