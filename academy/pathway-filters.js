/* SURAKSHA Academy: dependent Board/University → Class/Level → Course → Chapter filters */
(()=>{'use strict';
const cfg={
 economics:{course:'Economics',subject:'Economics'},
 english:{course:'English & Communication',subject:'English & Communication'},
 'soft-skills':{course:'Soft Skills',subject:'Soft Skills'},
 'life-skills':{course:'Life Skills',subject:'Life Skills'},
 notes:{course:'Notes & Assignments',subject:'Notes & Assignments'},
 assessment:{course:'Tests & Assessment',subject:'Tests & Assessment'}
};
const key='sb_publishable_ZhNj-Kru4TTt6Bc2yZpUwg_Wg706wd8',url='https://fdydvukyarrnrojpcyum.supabase.co';
const pathway=document.body.dataset.pathway,meta=cfg[pathway];if(!meta)return;
const style=document.createElement('style');style.textContent=`
#academy-course-filters{margin:24px 0 8px;padding:22px;border:1px solid #d8e6f7;border-radius:20px;background:linear-gradient(115deg,#e6f5ff,#f0edff 55%,#e4faf2);box-shadow:0 12px 28px #153b6814}
#academy-course-filters h3{margin:0 0 5px;color:#12365f;font-size:21px}
#academy-course-filters p{margin:0 0 16px;color:#536982;font-size:14px}
.academy-filter-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.academy-filter-grid label{display:grid;gap:6px;color:#183d68;font-size:12px;font-weight:850}
.academy-filter-grid select{width:100%;min-width:0;min-height:46px;padding:10px 34px 10px 12px;border:1px solid #b8cce5;border-radius:11px;background:#fff;color:#203b5d;font:600 14px system-ui;box-shadow:0 3px 8px #17395b0c}
.academy-filter-grid select:focus{outline:3px solid #a5b4fc;border-color:#5146e5}
#academy-filter-status{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;color:#435c7a;font-size:13px;font-weight:750}
#academy-filter-reset{border:0;border-radius:999px;padding:8px 13px;background:linear-gradient(100deg,#174b9a,#7041d8);color:#fff;font-weight:850;cursor:pointer}
@media(max-width:760px){.academy-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#academy-course-filters{padding:16px}}
@media(max-width:420px){.academy-filter-grid{grid-template-columns:1fr}}
`;document.head.append(style);
const main=document.querySelector('main');if(!main)return;
const panel=document.createElement('section');panel.id='academy-course-filters';panel.setAttribute('aria-label','Filter learning resources');
panel.innerHTML='<h3>Find resources by your syllabus</h3><p>Choose your board or university, class or level, course and chapter. The lists update as you make each selection.</p><div class="academy-filter-grid"><label>Board / University<select id="af-board"><option value="">All boards & universities</option></select></label><label>Class / Level<select id="af-level"><option value="">All classes & levels</option></select></label><label>Course / Subject<select id="af-course"><option value="">All courses</option></select></label><label>Chapter / Topic<select id="af-topic"><option value="">All chapters & topics</option></select></label></div><div id="academy-filter-status" aria-live="polite"><span>Loading syllabus options…</span><button id="academy-filter-reset" type="button">Reset filters</button></div>';
main.insertBefore(panel,main.firstChild);
const els={board:panel.querySelector('#af-board'),level:panel.querySelector('#af-level'),course:panel.querySelector('#af-course'),topic:panel.querySelector('#af-topic')};
const status=panel.querySelector('#academy-filter-status span');
const norm=s=>String(s||'').trim();
const unique=a=>[...new Set(a.map(norm).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
const splitBoard=s=>String(s||'').split(';').map(x=>x.trim()).filter(Boolean);
function options(el,values,placeholder,selected=''){el.innerHTML='<option value="">'+placeholder+'</option>'+values.map(v=>'<option value="'+v.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'">'+v.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</option>').join('');el.value=values.includes(selected)?selected:''}
function selectedRows(){return rows.filter(r=>(!els.board.value||splitBoard(r.board).includes(els.board.value))&&(!els.level.value||r.level===els.level.value)&&(!els.course.value||r.course===els.course.value)&&(!els.topic.value||String(r.chapter_coverage||'').toLowerCase().includes(els.topic.value.toLowerCase())))}
let rows=[];
function refreshOptions(changed){const prev={board:els.board.value,level:els.level.value,course:els.course.value,topic:els.topic.value};
 const base=rows.filter(r=>!els.board.value||splitBoard(r.board).includes(els.board.value));
 options(els.level,unique(base.map(r=>r.level)),'All classes & levels',changed==='level'?prev.level:prev.level);
 const byLevel=base.filter(r=>!els.level.value||r.level===els.level.value);
 options(els.course,unique(byLevel.map(r=>r.course)),'All courses',prev.course);
 const byCourse=byLevel.filter(r=>!els.course.value||r.course===els.course.value);
 const topics=unique(byCourse.flatMap(r=>String(r.chapter_coverage||'').split(/[;\n|]/).map(t=>t.trim()).filter(t=>t.length>2&&t.length<85)));
 options(els.topic,topics,'All chapters & topics',prev.topic);
}
function apply(){const chosen=selectedRows(),allowed=new Set(chosen.map(r=>r.resource_title));let visible=0,total=0;
 document.querySelectorAll('main .resource').forEach(card=>{const title=card.querySelector('h3')?.textContent?.trim();if(!title)return;const rec=rows.find(r=>r.resource_title===title);if(!rec)return;total++;const show=allowed.has(rec.resource_title);card.hidden=!show;if(show)visible++});
 document.querySelectorAll('main .card').forEach(card=>{const show=!els.board.value&&!els.level.value&&!els.course.value&&!els.topic.value;card.hidden=!show});
 status.textContent=(visible+' matching resources shown')+(total?' · '+(total-visible)+' filtered out':'')+'. Use the selectors to refine your results.';
}
function update(){refreshOptions();apply()}
Object.values(els).forEach(el=>el.addEventListener('change',()=>{refreshOptions();apply()}));
panel.querySelector('#academy-filter-reset').addEventListener('click',()=>{Object.values(els).forEach(el=>el.value='');refreshOptions();apply()});
(async()=>{try{const res=await fetch(url+'/rest/v1/academy_open_learning_resources?select=resource_title,board,level,course,subject,chapter_coverage&is_published=eq.true&subject=eq.'+encodeURIComponent(meta.subject)+'&order=resource_title',{headers:{apikey:key,Authorization:'Bearer '+key}});if(!res.ok)throw new Error('Could not load syllabus filters');rows=await res.json();if(!Array.isArray(rows))rows=[];
 // Economics has multiple degree and school courses; other pathways remain scoped to their subject.
 if(pathway!=='economics')rows=rows.filter(r=>r.course===meta.course||r.subject===meta.subject);
 options(els.board,unique(rows.flatMap(r=>splitBoard(r.board))),'All boards & universities');
 refreshOptions();apply();
 if(!rows.length)status.textContent='Syllabus-specific resources are being added. Filters will appear as verified records are published.';
 }catch(e){console.error('Academy syllabus filters unavailable',e);status.textContent='Filters could not load right now. Please refresh the page.'}})();
})();