"use strict";
const byId=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const icons={
"AI & productivity":'<path d="M12 3v4m0 10v4M3 12h4m10 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/><circle cx="12" cy="12" r="4"/>',
"Coding & cloud":'<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
"Design & media":'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
"Devices":'<rect x="4" y="3" width="16" height="13" rx="2"/><path d="M2 20h20"/>',
"Learning":'<path d="m2 8 10-5 10 5-10 5zM6 10v6c4 4 8 4 12 0v-6"/>',
"Lifestyle":'<path d="M4 13v-2a8 8 0 0 1 16 0v2M4 13h3v7H4zm13 0h3v7h-3z"/>',
"Scholarships":'<path d="M5 3h14v18l-7-4-7 4zM8 8h8m-8 4h8"/>'
};
const cats=[...new Set(OFFERS.map(o=>o.category))];
const stamp=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const dateNow=['year','month','day'].map(t=>stamp.find(p=>p.type===t).value).join('-');
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const editorialDate=o=>formatDate(o.verified||'2026-12-24')+(o.verified?'':' (initial review)');
const formatDate=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const safeURL=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u.href:null}catch{return null}};
const knownSources=new Map(OFFERS.map(o=>[o.source,o]));
let monitor=null, reportIsFresh=false, sourceRecords=new Map(), deadlineHint=null;
const sleepDays=72*60*60*1000;
function deadline(o){return o.id===1&&deadlineHint?deadlineHint:o.deadline}
function expired(o){return o.type==='Expired / unavailable'||(validDate(deadline(o))&&dateNow>deadline(o))}
function timing(o){return expired(o)&&o.type!=='Expired / unavailable'?'Recorded deadline passed':o.id===1&&deadlineHint?'Published deadline: '+formatDate(deadlineHint):o.timing}
function listingStatus(o){return o.region?'regional':expired(o)?'expired':o.type==='Upcoming 2027'?'upcoming':o.type==='Check eligibility'?'eligibility':'current'}
const listingLabels={regional:'Region restricted',expired:'Expired / ended',upcoming:'Announced / enrolling',eligibility:'Check eligibility',current:'Listed as ongoing'};
function hasPendingChange(s,o){return typeof s?.changed_at==='string'&&validDate(s.changed_at.slice(0,10))&&(o.verified||'2026-12-24')<=s.changed_at.slice(0,10)}
function sourceKind(o){
 const s=sourceRecords.get(o.source);
 if(!reportIsFresh||!s)return 'unchecked';
 if(s.status==='checked')return hasPendingChange(s,o)?'changed':'read';
 if(s.status.startsWith('source text changed'))return 'changed';
 return 'unavailable';
}
const sourceLabels={read:'Public text read · not eligibility verification',changed:'Source changed · review before claiming',unavailable:'Source unavailable / restricted',unchecked:'Source not recently checked'};
function sourceNote(o){let k=sourceKind(o);return '<p class="source-state '+k+'"><span aria-hidden="true"></span>'+esc(sourceLabels[k])+'</p>'}
let saved=new Set(), persistenceOK=true;
try{const arr=JSON.parse(localStorage.getItem('cinifx-saved')||'[]');if(Array.isArray(arr))saved=new Set(arr.map(Number).filter(id=>OFFERS.some(o=>o.id===id)));else persistenceOK=false}catch{persistenceOK=false}
let savedOnly=false,lastFocus=null, pageLimit=12,currentItems=[], activeDetail=null;
const bookmark='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 4h12v17l-6-4-6 4z"/></svg>';
function storeSave(write=false){
 if(write)try{localStorage.setItem('cinifx-saved',JSON.stringify([...saved]));persistenceOK=true}catch{persistenceOK=false}
 byId('saveNotice').hidden=persistenceOK;
 byId('saveNotice').textContent='Browser storage is unavailable. Saved offers may not persist after you leave.';
 byId('savedCount').textContent=saved.size;byId('savedCount').hidden=!saved.size;
 document.querySelectorAll('[data-save]').forEach(b=>{const id=+b.dataset.save,o=OFFERS.find(x=>x.id===id);if(!o)return;let active=saved.has(id);b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',(active?'Unsave ':'Save ')+o.name)});
}
function badge(o){let status=listingStatus(o),label=status==='current'?o.type:listingLabels[status];return '<span class="badge '+(expired(o)?'expired':status==='upcoming'?'upcoming':o.type.startsWith('Free')?'free':'')+'">'+esc(label)+'</span>'}
const photoFor=o=>Number.isInteger(o.id)&&o.id>=1&&o.id<=46?'student-photo-offer-'+String(o.id).padStart(2,'0')+'.webp':'student-campus.webp';
function visual(o,cls){return '<div class="'+cls+'" aria-hidden="true"><img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" data-src="'+photoFor(o)+'" alt="" width="720" height="358" loading="lazy" decoding="async"></div>'}
function providerLink(o,cls,label){const u=safeURL(o.url);return u?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer" class="'+cls+'">'+label+'</a>':'<span>Official URL unavailable</span>'}
let imageObserver=null;
function hydrateImages(){
 const images=document.querySelectorAll('img[data-src]');
 if(!('IntersectionObserver' in window)){images.forEach(img=>{img.src=img.dataset.src;delete img.dataset.src});return}
 if(!imageObserver)imageObserver=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{if(isIntersecting){target.src=target.dataset.src;delete target.dataset.src;imageObserver.unobserve(target)}}),{rootMargin:'100px'});
 imageObserver.disconnect();images.forEach(img=>imageObserver.observe(img));
}
function featured(o){return '<article class="feature '+esc(o.theme)+'"><div class="copy"><p class="kicker">'+esc(timing(o))+'</p><h3>'+esc(o.name)+'</h3><p class="price">'+esc(o.price)+'</p><p class="summary">'+esc(o.summary)+'</p></div>'+visual(o,'art')+'<div class="bottom"><span>'+esc(o.audience)+'</span><button class="primary" data-detail="'+o.id+'" aria-label="View '+esc(o.name)+' offer">View offer</button></div></article>'}
function card(o){return '<article class="offer" data-offer="'+o.id+'">'+visual(o,'offer-visual')+'<div class="offer-top"><h3>'+esc(o.name)+'</h3>'+badge(o)+'</div><button class="save" data-save="'+o.id+'" aria-pressed="false" aria-label="Save '+esc(o.name)+'">'+bookmark+'</button><div class="price">'+esc(o.price)+'</div><p>'+esc(o.summary)+'</p><div class="meta">'+esc(o.audience)+' · '+esc(timing(o))+'</div>'+sourceNote(o)+'<div class="linkrow"><button class="link" data-detail="'+o.id+'" aria-label="Details for '+esc(o.name)+'">Offer details</button>'+providerLink(o,'link',expired(o)?'Official terms':'Official site')+'</div></article>'}
function refreshShelves(){
 byId('featured').innerHTML=OFFERS.filter(o=>[1,2,42,41,3,4,6,11,16,43,44].includes(o.id)&&!expired(o)).map(featured).join('');
 const future=OFFERS.filter(o=>o.type==='Upcoming 2027'&&!expired(o));
 byId('future').innerHTML=future.map(featured).join('');
 byId('upcomingCount').textContent=future.length;
 byId('futureEmpty').hidden=future.length>0;
 byId('archived').innerHTML=OFFERS.filter(expired).map(card).join('')||'<p class="note">No expired listings in this edition.</p>';
}
byId('offerCount').textContent=OFFERS.length;
byId('categoryCount').textContent=cats.length;
byId('latestReview').textContent=formatDate(OFFERS.map(o=>o.verified||'2026-12-24').filter(validDate).sort().at(-1));
byId('categories').innerHTML=cats.map((c,i)=>'<button class="cat" data-category="'+esc(c)+'"><div class="cat-icon '+['sky','blue','violet','silver','mint','rose','peach'][i]+'"><svg aria-hidden="true" viewBox="0 0 24 24">'+icons[c]+'</svg></div>'+esc(c)+'</button>').join('');
byId('category').innerHTML+=cats.map(c=>'<option>'+esc(c)+'</option>').join('');
const noProof=new Set([5,14,15,18,19,28,29,31,32,34,35,36]);
const tamilAliases={'AI & productivity':'செயற்கை நுண்ணறிவு ஏஐ எழுதுதல் உற்பத்தித்திறன்','Coding & cloud':'நிரலாக்கம் மென்பொருள் கிளவுட்','Design & media':'வடிவமைப்பு வீடியோ எடிட்டிங் அனிமேஷன்','Devices':'கணினி மடிக்கணினி கைப்பேசி','Learning':'கல்வி கற்றல் பாடநெறி','Lifestyle':'இசை விமானம்','Scholarships':'உதவித்தொகை மாணவர்'};
function matches(o,q){const search=[...Object.values(o),tamilAliases[o.category]||'',o.type.startsWith('Free')?'இலவசம்':'',o.type==='Discount'?'சலுகை தள்ளுபடி':''].join(' ').toLowerCase();return !q||q.split(/\s+/).every(word=>search.includes(word))}
function render({resetLimit=false,restore=false}={}){
 if(resetLimit)pageLimit=12;
 const focused=restore&&document.activeElement?.closest('#results,#archived')?{save:document.activeElement.dataset.save,detail:document.activeElement.dataset.detail}:null;
 const q=byId('query').value.toLowerCase().trim(),level=byId('level').value,cat=byId('category').value,type=byId('type').value,status=byId('status').value;
 currentItems=OFFERS.filter(o=>matches(o,q)&&(!level||(level==='all'?noProof.has(o.id):o.audience==='All learners'||o.audience.toLowerCase().includes(level)))&&(!cat||o.category===cat)&&(!type||(type==='Expired / unavailable'?expired(o):!expired(o)&&(type==='Free'?o.type.startsWith('Free'):o.type===type)))&&(!status||listingStatus(o)===status||sourceKind(o)===status)&&(!savedOnly||saved.has(o.id)));
 byId('results').innerHTML=currentItems.slice(0,pageLimit).map(card).join('');
 byId('resultCount').textContent=currentItems.length+' of '+OFFERS.length+' listings'+(currentItems.length>pageLimit?' · showing '+pageLimit:'');
 byId('empty').hidden=currentItems.length>0;byId('showMore').hidden=currentItems.length<=pageLimit;
 byId('toggleSaved').setAttribute('aria-pressed',String(savedOnly));storeSave();hydrateImages();
 if(focused){const el=focused.save?document.querySelector('#results [data-save="'+focused.save+'"]'):focused.detail?document.querySelector('#results [data-detail="'+focused.detail+'"]'):null;(el||byId('toggleSaved')).focus({preventScroll:true})}
}
function reset(){['query','level','category','type','status'].forEach(id=>byId(id).value='');savedOnly=false;render({resetLimit:true})}
const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
function jump(focus=false){byId('directory').scrollIntoView({behavior:motion()});if(focus)byId('query').focus({preventScroll:true})}
function detailBody(o){
 const source=safeURL(o.source);
 return visual(o,'detail-visual')+'<h2 id="detailTitle">'+esc(o.name)+'</h2>'+badge(o)+'<div class="bigprice">'+esc(o.price)+'</div><p>'+esc(o.summary)+'</p><div class="facts"><h3>Who can claim?</h3><p>'+esc(o.terms)+'</p><h3>Availability</h3><p>'+esc(timing(o))+(o.region?' · '+esc(o.region):'')+'</p><h3>Student level</h3><p>'+esc(o.audience)+'</p>'+sourceNote(o)+'</div><div class="actions">'+providerLink(o,'primary',expired(o)?'View official terms':'Visit official provider')+(source?'<a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">Eligibility / source</a>':'')+'<button class="pill detail-save" aria-pressed="false" data-save="'+o.id+'">'+bookmark+' Save offer</button></div><small>Last editorial review: '+esc(editorialDate(o))+'. For current availability, price and renewal terms, confirm on the provider website. CINI FX never asks for your student ID or payment.</small>';
}
function show(o){if(!o)return;lastFocus=document.activeElement;activeDetail=o;byId('detailBody').innerHTML=detailBody(o);storeSave();byId('details').showModal();hydrateImages();byId('close').focus();}
document.addEventListener('click',e=>{
 const d=e.target.closest('[data-detail]');if(d){show(OFFERS.find(o=>o.id===+d.dataset.detail));return}
 const s=e.target.closest('[data-save]');if(s){const id=+s.dataset.save;if(!OFFERS.some(o=>o.id===id))return;saved.has(id)?saved.delete(id):saved.add(id);storeSave(true);if(savedOnly)render({restore:true});return}
 const c=e.target.closest('[data-category]');if(c){reset();byId('category').value=c.dataset.category;render();jump(true);return}
 const n=e.target.closest('[data-nav]');if(n){e.preventDefault();reset();byId('type').value=n.dataset.nav;render();jump(true);return}
 const r=e.target.closest('[data-scroll]');if(r){byId(r.dataset.scroll).scrollBy({left:+r.dataset.dir*380,behavior:motion()})}
});
let searchTimer;
byId('query').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>render({resetLimit:true}),110)});
['level','category','type','status'].forEach(i=>byId(i).addEventListener('change',()=>render({resetLimit:true})));
byId('searchJump').onclick=()=>jump(true);
byId('savedJump').onclick=()=>{reset();savedOnly=true;render();jump(true)};
byId('toggleSaved').onclick=()=>{savedOnly=!savedOnly;render({resetLimit:true})};
byId('reset').onclick=reset;byId('clearEmpty').onclick=()=>{reset();jump(true)};
byId('showMore').onclick=()=>{let index=pageLimit;pageLimit+=12;render();byId('results').children[index]?.querySelector('[data-detail]')?.focus()};
byId('close').onclick=()=>byId('details').close();byId('details').addEventListener('click',e=>{if(e.target===byId('details'))byId('details').close()});byId('details').addEventListener('close',()=>{activeDetail=null;(lastFocus?.isConnected?lastFocus:byId('query'))?.focus()});
let theme='dark';try{if(localStorage.getItem('cinifx-student-theme-v1')==='light')theme='light'}catch{}
function applyTheme(){document.documentElement.dataset.theme=theme;byId('themeToggle').setAttribute('aria-label','Switch to '+(theme==='dark'?'light':'dark')+' theme');byId('themeToggle').setAttribute('aria-pressed',String(theme==='light'));document.querySelector('meta[name=theme-color]').content=theme==='dark'?'#11151c':'#f5f5f7'}
byId('themeToggle').onclick=()=>{theme=theme==='dark'?'light':'dark';applyTheme();try{localStorage.setItem('cinifx-student-theme-v1',theme)}catch{}};
applyTheme();refreshShelves();render();
// Automatic public-source text is never proof of eligibility. Only allow
// a current exact-provider deadline as a provisional source-backed signal.
async function loadMonitor(){
 byId('monitorRetry').hidden=true;byId('monitor-summary').textContent='Loading the most recent automatic report…';
 try{
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),8000);
  let m;try{const r=await fetch('source-status.json',{cache:'no-cache',signal:controller.signal});if(!r.ok)throw Error('HTTP '+r.status);m=await r.json()}finally{clearTimeout(timeout)}
  const checkedDate=new Date(m.checked_at);
  if(m.schema!==1||!Array.isArray(m.sources)||isNaN(+checkedDate)||checkedDate.getTime()>Date.now()+3600000)throw Error('Invalid source report');
  monitor=m;reportIsFresh=Date.now()-checkedDate.getTime()<=sleepDays;
  sourceRecords=new Map(m.sources.filter(s=>s&&knownSources.has(s.url)&&typeof s.status==='string').map(s=>[s.url,s]));
  const records=[...sourceRecords.values()];
  const read=records.filter(s=>s.status==='checked'||s.status.startsWith('source text changed')).length;
  const changed=records.filter(s=>s.status.startsWith('source text changed')||(s.status==='checked'&&OFFERS.some(o=>o.source===s.url&&hasPendingChange(s,o))));
  const attention=records.filter(s=>s.status!=='checked'||changed.includes(s));
  const missing=knownSources.size-records.length;
  byId('monitor-title').textContent='Last automatic check: '+checkedDate.toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST';
  byId('monitor-summary').textContent=(reportIsFresh?'':'Report is stale (older than 72 hours). ')+read+' of '+knownSources.size+' listed sources returned useful text. '+changed.length+' changed or pending review; '+(attention.length-changed.length+missing)+' unavailable or not checked.';
  byId('monitor-note').textContent='Reading provider text does not verify current offers, prices, eligibility or checkout. Confirm independently; CINI FX does not receive student documents or payments.';
  byId('monitor-changes').textContent=changed.length?'Changed text is flagged for editorial review, not treated as a verified new offer.':'No source-text changes were flagged in this report.';
  byId('sourceDetails').hidden=!attention.length&&!missing;
  byId('sourceList').innerHTML=attention.map(s=>'<li><a href="'+esc(safeURL(s.url))+'" target="_blank" rel="noopener noreferrer">'+esc(knownSources.get(s.url).name)+'</a> — '+esc(s.status==='checked'&&changed.includes(s)?'source text changed — editorial review pending':s.status)+'</li>').join('')+(missing?'<li>'+missing+' listed sources were absent from this report.</li>':'');
  // A restricted/failed fetch cannot silently extend a promotional deadline.
  const g=sourceRecords.get(OFFERS.find(o=>o.id===1).source);
  deadlineHint=reportIsFresh&&g&&(g.status==='checked'||g.status.startsWith('source text changed'))&&g.explicit_deadline?.offer_id===1&&validDate(g.explicit_deadline.date)?g.explicit_deadline.date:null;
  refreshShelves();render({restore:true});
  // If a detail is open, do not reconstruct its controls; update only status.
  if(activeDetail){const node=byId('detailBody').querySelector('.source-state');if(node){const temp=document.createElement('div');temp.innerHTML=sourceNote(activeDetail);node.replaceWith(temp.firstElementChild)}}
 }catch{
  monitor=null;reportIsFresh=false;sourceRecords.clear();deadlineHint=null;
  byId('monitor-title').textContent='Latest source check unavailable';
  byId('monitor-summary').textContent='The automatic report could not be loaded. Curated listings are still available, but their current availability is unverified.';
  byId('monitor-note').textContent='Visit the official provider website for up-to-date terms.';
  byId('monitorRetry').hidden=false;byId('sourceDetails').hidden=true;byId('monitor-changes').textContent='';
  refreshShelves();render({restore:true});
 }
}
byId('monitorRetry').onclick=loadMonitor;loadMonitor();
