/* SURAKSHA Academy: dependent syllabus filters with live, clickable resource results */
(()=>{'use strict';
const cfg={
 economics:{course:'Economics',subject:'Economics'},
 english:{course:'English & Communication',subject:'English Communication'},
 'soft-skills':{course:'Soft Skills',subject:'Soft Skills'},
 'life-skills':{course:'Life Skills',subject:'Life Skills'},
 notes:{course:'Notes & Assignments',subject:'Study Skills'},
 assessment:{course:'Tests & Assessment',subject:'Assessment'}
};
const key='sb_publishable_ZhNj-Kru4TTt6Bc2yZpUwg_Wg706wd8',url='https://fdydvukyarrnrojpcyum.supabase.co';
const pathway=document.body.dataset.pathway,meta=cfg[pathway];if(!meta)return;
const style=document.createElement('style');style.textContent=`
#academy-course-filters{margin:24px 0 8px;padding:22px;border:1px solid #d8e6f7;border-radius:20px;background:linear-gradient(115deg,#e6f5ff,#f0edff 55%,#e4faf2);box-shadow:0 12px 28px #153b6814}
#academy-course-filters h3{margin:0 0 5px;color:#12365f;font-size:21px}
#academy-course-filters>p{margin:0 0 16px;color:#536982;font-size:14px}
.academy-filter-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.academy-filter-grid label{display:grid;gap:6px;color:#183d68;font-size:12px;font-weight:850}
.academy-filter-grid select{width:100%;min-width:0;min-height:46px;padding:10px 34px 10px 12px;border:1px solid #b8cce5;border-radius:11px;background:#fff;color:#203b5d;font:600 14px system-ui;box-shadow:0 3px 8px #17395b0c}
.academy-filter-grid select:focus{outline:3px solid #a5b4fc;border-color:#5146e5}
#academy-filter-status{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;color:#435c7a;font-size:13px;font-weight:750;flex-wrap:wrap}
#academy-filter-reset{border:0;border-radius:999px;padding:8px 13px;background:linear-gradient(100deg,#174b9a,#7041d8);color:#fff;font-weight:850;cursor:pointer}
#academy-filter-results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}
.academy-filter-result{min-width:0;padding:16px;border:1px solid #d7e4f5;border-radius:15px;background:rgba(255,255,255,.94);box-shadow:0 5px 16px rgba(20,52,92,.07);overflow-wrap:anywhere}
.academy-filter-result h4{margin:7px 0 6px;color:#174b87;font-size:16px;line-height:1.35}
.academy-filter-result p{margin:6px 0;color:#536982;font-size:13px;line-height:1.5}
.academy-filter-result a{display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:9px 13px;border-radius:999px;background:linear-gradient(105deg,#174b9a,#7041d8);color:#fff!important;text-decoration:none!important;font-size:13px;font-weight:850}
.academy-filter-result a:hover{filter:brightness(1.08)}
.academy-filter-result .af-meta{display:flex;gap:6px;flex-wrap:wrap}
.academy-filter-result .af-meta span{padding:4px 8px;border-radius:99px;background:#edf4ff;color:#31527b;font-size:11px;font-weight:750}
.academy-filter-empty{grid-column:1/-1;padding:16px;border:1px dashed #a9bfd9;border-radius:14px;color:#526783;background:#fff}
@media(max-width:760px){.academy-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#academy-course-filters{padding:16px}#academy-filter-results{grid-template-columns:1fr}}
@media(max-width:420px){.academy-filter-grid{grid-template-columns:1fr}#academy-filter-status{align-items:stretch}#academy-filter-reset{align-self:flex-start}}
`;document.head.append(style);
const main=document.querySelector('main');if(!main)return;
const panel=document.createElement('section');panel.id='academy-course-filters';panel.setAttribute('aria-label','Filter learning resources');
panel.innerHTML='<h3>Find resources by your syllabus</h3><p>Choose your board or university, class or level, course and chapter. The matching learning resources and their original links appear below.</p><div class="academy-filter-grid"><label>Board / University<select id="af-board"><option value="">All boards & universities</option></select></label><label>Class / Level<select id="af-level"><option value="">All classes & levels</option></select></label><label>Course / Subject<select id="af-course"><option value="">All courses</option></select></label><label>Chapter / Topic<select id="af-topic"><option value="">All chapters & topics</option></select></label></div><div id="academy-filter-status" aria-live="polite"><span>Loading syllabus options and resources…</span><button id="academy-filter-reset" type="button">Reset filters</button></div><div id="academy-filter-results" aria-live="polite"></div>';
main.insertBefore(panel,main.firstChild);
const els={board:panel.querySelector('#af-board'),level:panel.querySelector('#af-level'),course:panel.querySelector('#af-course'),topic:panel.querySelector('#af-topic')};
const status=panel.querySelector('#academy-filter-status span'),results=panel.querySelector('#academy-filter-results');
const norm=s=>String(s||'').trim();
const unique=a=>[...new Set(a.map(norm).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
const splitBoard=s=>String(s||'').split(';').map(x=>x.trim()).filter(Boolean);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=s=>{try{const u=new URL(String(s||''));return ['http:','https:'].includes(u.protocol)?u.href:''}catch(_){return ''}};
function options(el,values,placeholder,selected=''){el.innerHTML='<option value="">'+placeholder+'</option>'+values.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');el.value=values.includes(selected)?selected:''}
function selectedRows(){return rows.filter(r=>(!els.board.value||splitBoard(r.board).includes(els.board.value))&&(!els.level.value||r.level===els.level.value)&&(!els.course.value||r.course===els.course.value)&&(!els.topic.value||String(r.chapter_coverage||'').toLowerCase().includes(els.topic.value.toLowerCase()))).sort((a,b)=>String(a.resource_title||'').localeCompare(String(b.resource_title||'')))}
let rows=[];
function refreshOptions(){const prev={level:els.level.value,course:els.course.value,topic:els.topic.value};
 const byBoard=rows.filter(r=>!els.board.value||splitBoard(r.board).includes(els.board.value));
 options(els.level,unique(byBoard.map(r=>r.level)),'All classes & levels',prev.level);
 const byLevel=byBoard.filter(r=>!els.level.value||r.level===els.level.value);
 options(els.course,unique(byLevel.map(r=>r.course)),'All courses',prev.course);
 const byCourse=byLevel.filter(r=>!els.course.value||r.course===els.course.value);
 const topics=unique(byCourse.flatMap(r=>String(r.chapter_coverage||'').split(/[;\n|]/).map(t=>t.trim()).filter(t=>t.length>2&&t.length<100)));
 options(els.topic,topics,'All chapters & topics',prev.topic);
}
function renderResults(chosen){
 if(!chosen.length){results.innerHTML='<div class="academy-filter-empty">No resources match these selections. Try a broader board, level or course, or reset the filters.</div>';return}
 results.innerHTML=chosen.map(r=>{
  const link=safeUrl(r.resource_url),metaBits=[r.board,r.level,r.course].filter(Boolean);
  return '<article class="academy-filter-result"><span class="pill">'+esc(String(r.resource_kind||'learning resource').replaceAll('_',' '))+'</span><h4>'+esc(r.resource_title||'Learning resource')+'</h4><div class="af-meta">'+metaBits.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'+(r.description?'<p>'+esc(r.description)+'</p>':'')+(r.chapter_coverage?'<p><b>Topics:</b> '+esc(r.chapter_coverage)+'</p>':'')+'<p>'+esc(String(r.access_status||'access details').replaceAll('_',' '))+' · '+esc(String(r.rights_status||'source terms').replaceAll('_',' '))+'</p>'+(link?'<a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">Open original resource ↗</a>':'<p><b>Link unavailable:</b> this record needs a verified resource URL.</p>')+'</article>';
 }).join('');
}
function apply(){const chosen=selectedRows();renderResults(chosen);status.textContent=chosen.length+' matching resource'+(chosen.length===1?'':'s')+' found. Select a resource card below to open its original learning material.'}
function update(){refreshOptions();apply()}
Object.values(els).forEach(el=>el.addEventListener('change',update));
panel.querySelector('#academy-filter-reset').addEventListener('click',()=>{Object.values(els).forEach(el=>el.value='');refreshOptions();apply()});
(async()=>{try{
 const fields='resource_title,resource_kind,chapter_coverage,description,resource_url,access_status,rights_status,course,board,level,institution,subject';
 const res=await fetch(url+'/rest/v1/academy_open_learning_resources?select='+fields+'&is_published=eq.true&order=resource_title',{headers:{apikey:key,Authorization:'Bearer '+key}});
 if(!res.ok)throw new Error('Resource service returned HTTP '+res.status);
 const data=await res.json();rows=Array.isArray(data)?data.filter(r=>r.course===meta.course||r.subject===meta.subject):[];
 options(els.board,unique(rows.flatMap(r=>splitBoard(r.board))),'All boards & universities');
 refreshOptions();apply();
 if(!rows.length)status.textContent='No published resources are currently connected to this pathway. Please check back as verified resources are added.';
 }catch(e){console.error('Academy syllabus filters unavailable',e);status.textContent='The resource service is temporarily unavailable. Please refresh the page shortly.';results.innerHTML='<div class="academy-filter-empty">We could not load the resource catalogue. The existing Academy content remains available below.</div>'}})();
})();