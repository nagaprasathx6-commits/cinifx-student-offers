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
const stamp=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()); const dateNow=['year','month','day'].map(t=>stamp.find(p=>p.type===t).value).join('-');
function expired(o){return o.type==='Expired / unavailable'||(o.deadline&&dateNow>o.deadline)}
function timing(o){return expired(o)&&o.type!=='Expired / unavailable'?'Deadline passed':o.timing}
let saved=new Set();try{saved=new Set(JSON.parse(localStorage.getItem('cinifx-saved')||'[]'))}catch{}
let savedOnly=false,lastFocus=null, sourceMonitor=null;
const monitored=(id)=>sourceMonitor?.sources?.find(s=>s.offer_ids.includes(id));
function editorialDate(o){return o.verified?new Date(o.verified+"T12:00:00Z").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}):"24 Dec 2026 (initial review)"}
function sourceNote(o){const s=monitored(o.id);return s?'<p class="meta"><strong>Automated source check:</strong> '+esc(s.status)+'</p>':'';}
const bookmark='<svg viewBox="0 0 24 24"><path d="M6 4h12v17l-6-4-6 4z"/></svg>';
const storeSave=()=>{try{localStorage.setItem('cinifx-saved',JSON.stringify([...saved]))}catch{}byId('savedCount').textContent=saved.size;byId('savedCount').hidden=!saved.size;document.querySelectorAll('[data-save]').forEach(b=>{let active=saved.has(+b.dataset.save);b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',(active?'Unsave ':'Save ')+OFFERS.find(o=>o.id===+b.dataset.save).name)})};
function badge(o){return '<span class="badge '+(expired(o)?'expired':o.type==='Upcoming 2027'?'upcoming':o.type.startsWith('Free')?'free':'')+'">'+esc(expired(o)?'Expired / unavailable':o.type)+'</span>'}
const photoMap={"1":1,"2":2,"3":3,"4":4,"5":5,"6":6,"7":6,"8":2,"9":14,"10":13,"11":8,"12":8,"13":13,"14":13,"15":7,"16":3,"17":7,"18":7,"19":13,"20":1,"21":1,"22":15,"23":4,"24":4,"25":9,"26":9,"27":10,"28":5,"29":5,"30":14,"31":11,"32":12,"33":16,"34":7,"35":3,"36":2,"37":4,"38":1,"39":2,"40":1,"41":3,"42":3,"43":7,"44":6,"45":6,"46":2};
const photoFor=o=>'student-photo-'+String(photoMap[o.id]||({'AI & productivity':1,'Coding & cloud':2,'Design & media':3,Devices:4,Learning:5,Lifestyle:9,Scholarships:16}[o.category])||1).padStart(2,'0')+'.webp';
function visual(o,cls){return '<div class="'+cls+'" aria-hidden="true"><img src="'+photoFor(o)+'" alt="" width="352" height="352" loading="lazy" decoding="async"></div>'}
function featured(o){return '<article class="feature '+o.theme+'"><div class="copy"><p class="kicker">'+esc(timing(o))+'</p><h3>'+esc(o.name)+'</h3><p class="price">'+esc(o.price)+'</p><p class="summary">'+esc(o.summary)+'</p></div>'+visual(o,'art')+'<div class="bottom"><span>'+esc(o.audience)+'</span><button class="primary" data-detail="'+o.id+'">View offer</button></div></article>'}
function card(o){return '<article class="offer">'+visual(o,'offer-visual')+'<div class="offer-top"><div><h3>'+esc(o.name)+'</h3>'+badge(o)+'</div></div><button class="save" data-save="'+o.id+'" aria-pressed="false" aria-label="Save '+esc(o.name)+'">'+bookmark+'</button><div class="price">'+esc(o.price)+'</div><p>'+esc(o.summary)+'</p><div class="meta">'+esc(o.audience)+' · '+esc(timing(o))+'</div>'+sourceNote(o)+'<div class="linkrow"><button class="link" data-detail="'+o.id+'">Offer details</button><a href="'+esc(o.url)+'" target="_blank" rel="noopener noreferrer" class="link">'+(expired(o)?'Official terms':'Official site')+'</a></div></article>'}
byId('featured').innerHTML=OFFERS.filter(o=>[1,2,42,41,3,4,6,11,16,43,44].includes(o.id)&&!expired(o)).map(featured).join('');
byId('future').innerHTML=OFFERS.filter(o=>o.type==='Upcoming 2027'&&!expired(o)).map(featured).join('');
byId('offerCount').textContent=OFFERS.length;
byId('categories').innerHTML=cats.map((c,i)=>'<button class="cat" data-category="'+esc(c)+'"><div class="cat-icon '+['sky','blue','violet','silver','mint','rose','peach'][i]+'"><svg viewBox="0 0 24 24">'+icons[c]+'</svg></div>'+esc(c)+'</button>').join('');
byId('category').innerHTML+=cats.map(c=>'<option>'+esc(c)+'</option>').join('');
function render(){const q=byId('query').value.toLowerCase().trim(), level=byId('level').value, cat=byId('category').value, type=byId('type').value;
const items=OFFERS.filter(o=>{let searchable=Object.values(o).join(' ').toLowerCase();return (!q||q.split(/\s+/).every(word=>searchable.includes(word)))&&(!level||(level==='all'?o.audience==='All learners':o.audience==='All learners'||o.audience.toLowerCase().includes(level)))&&(!cat||o.category===cat)&&(!type||(type==='Expired / unavailable'?expired(o):!expired(o)&&(type==='Free'?o.type.startsWith('Free'):o.type===type)))&&(!savedOnly||saved.has(o.id));});
byId('results').innerHTML=items.map(card).join('');byId('resultCount').textContent=items.length+' of '+OFFERS.length+' listings';byId('empty').hidden=items.length>0;byId('toggleSaved').setAttribute('aria-pressed',String(savedOnly));storeSave()}
function reset(){byId('query').value='';byId('level').value='';byId('category').value='';byId('type').value='';savedOnly=false;render()}
function jump(){byId('directory').scrollIntoView({behavior:'smooth'})}
function show(o){lastFocus=document.activeElement;byId('detailBody').innerHTML=visual(o,'detail-visual')+'<h2 id="detailTitle">'+esc(o.name)+'</h2>'+badge(o)+'<div class="bigprice">'+esc(o.price)+'</div><p>'+esc(o.summary)+'</p><div class="facts"><h3>Who can claim?</h3><p>'+esc(o.terms)+'</p><h3>Availability</h3><p>'+esc(timing(o))+'</p><h3>Student level</h3><p>'+esc(o.audience)+'</p>'+sourceNote(o)+'</div><div class="actions"><a class="primary" href="'+esc(o.url)+'" target="_blank" rel="noopener noreferrer">'+(expired(o)?'View official terms':'Visit official provider')+'</a><a href="'+esc(o.source)+'" target="_blank" rel="noopener noreferrer">Eligibility / source</a></div><small>Last editorial review: '+esc(editorialDate(o))+'. For current availability, price and renewal terms, confirm on the provider website. CINI FX never asks for your student ID or payment.</small>';byId('details').showModal();byId('close').focus()}
document.addEventListener('click',e=>{const d=e.target.closest('[data-detail]');if(d){show(OFFERS.find(o=>o.id===+d.dataset.detail));return}const s=e.target.closest('[data-save]');if(s){const id=+s.dataset.save;saved.has(id)?saved.delete(id):saved.add(id);if(savedOnly)render();else storeSave();return}const c=e.target.closest('[data-category]');if(c){reset();byId('category').value=c.dataset.category;render();jump();return}const n=e.target.closest('[data-nav]');if(n){e.preventDefault();reset();byId('type').value=n.dataset.nav;render();jump();return}const r=e.target.closest('[data-scroll]');if(r){byId(r.dataset.scroll).scrollBy({left:+r.dataset.dir*380,behavior:'smooth'})}});
['query','level','category','type'].forEach(i=>byId(i).addEventListener(i==='query'?'input':'change',render));
byId('searchJump').onclick=()=>{jump();byId('query').focus({preventScroll:true})};
byId('savedJump').onclick=()=>{reset();savedOnly=true;render();jump()};
byId('toggleSaved').onclick=()=>{savedOnly=!savedOnly;render()};
byId('reset').onclick=reset;byId('clearEmpty').onclick=reset;
byId('close').onclick=()=>byId('details').close();byId('details').addEventListener('click',e=>{if(e.target===byId('details'))byId('details').close()});byId('details').addEventListener('close',()=>lastFocus?.focus());
byId('archived').innerHTML=OFFERS.filter(expired).map(card).join('');
render();

// This public JSON is generated by the scheduled GitHub workflow. Never treat
// a successful page fetch, textual change or AI hint as proof of offer eligibility.
if(typeof fetch==="function") fetch("source-status.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("Unavailable");return r.json()}).then(m=>{
 if(m.schema!==1||!Array.isArray(m.sources))return;
 sourceMonitor=m;
 const stamp=new Date(m.checked_at);
 byId("monitor-title").textContent="Last automatic check: "+stamp.toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})+" IST";
 byId("monitor-summary").textContent=m.checked+" of "+m.total+" official sources returned useful text. "+m.changed+" changed since the previous check.";
 byId("monitor-note").textContent="Only clear, source-backed deadline changes are applied automatically. Other changes and source excerpts need review before claiming. "+m.ai_status+".";
 const byUrl=new Map(OFFERS.map(o=>[o.source,o]));
 const changed=m.sources.filter(s=>s.status.startsWith("source text changed")).slice(0,8);
 byId("monitor-changes").innerHTML=changed.map(s=>'<p><strong>'+esc(byUrl.get(s.url)?.name||new URL(s.url).hostname)+'</strong> — official terms changed; <a target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'">review source</a>.</p>').join("")+(m.hints||[]).slice(0,5).map(h=>'<p>Possible change: '+esc(h.evidence)+' <a target="_blank" rel="noopener noreferrer" href="'+esc(h.url)+'">Official source</a></p>').join("");
 // Only accept the exact known provider terms and date shape. Main claims are not rewritten by AI.
 const g=m.sources.find(s=>s.explicit_deadline?.offer_id===1&&s.url.startsWith("https://one.google.com/offer/studentoffer8?"));
 if(g&&/^\d{4}-\d{2}-\d{2}$/.test(g.explicit_deadline.date)){
  const o=OFFERS.find(x=>x.id===1);o.deadline=g.explicit_deadline.date;
  const formatted=new Date(o.deadline+"T12:00:00Z").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});o.timing="Check account • Terms end "+formatted;
  o.terms=o.terms.replace(/Terms list [^,]+,/,"Terms list "+formatted+",");
  byId("featured").innerHTML=OFFERS.filter(o=>[1,2,42,41,3,4,6,11,16,43,44].includes(o.id)&&!expired(o)).map(featured).join("");
 }
 render();
}).catch(()=>{});
