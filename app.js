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
let savedOnly=false,lastFocus=null;
const bookmark='<svg viewBox="0 0 24 24"><path d="M6 4h12v17l-6-4-6 4z"/></svg>';
const storeSave=()=>{try{localStorage.setItem('cinifx-saved',JSON.stringify([...saved]))}catch{}byId('savedCount').textContent=saved.size;byId('savedCount').hidden=!saved.size;document.querySelectorAll('[data-save]').forEach(b=>{let active=saved.has(+b.dataset.save);b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',(active?'Unsave ':'Save ')+OFFERS.find(o=>o.id===+b.dataset.save).name)})};
function badge(o){return '<span class="badge '+(expired(o)?'expired':o.type==='Upcoming 2027'?'upcoming':o.type.startsWith('Free')?'free':'')+'">'+esc(expired(o)?'Expired / unavailable':o.type)+'</span>'}
function featured(o){return '<article class="feature '+o.theme+'"><div class="copy"><p class="kicker">'+esc(timing(o))+'</p><h3>'+esc(o.name)+'</h3><p class="price">'+esc(o.price)+'</p><p class="summary">'+esc(o.summary)+'</p></div><div class="art" aria-hidden="true"><div class="orbit"></div><div class="orbit two"></div><div class="tile">'+esc(o.symbol)+'</div><div class="tile small">'+(o.type.startsWith('Free')?'₹0':o.type==='Upcoming 2027'?'27':o.type==='Check eligibility'?'?':'%')+'</div></div><div class="bottom"><span>'+esc(o.audience)+'</span><button class="primary" data-detail="'+o.id+'">View offer</button></div></article>'}
function card(o){return '<article class="offer"><div class="offer-top"><div class="mini '+o.theme+'" aria-hidden="true">'+esc(o.symbol)+'</div><div><h3>'+esc(o.name)+'</h3>'+badge(o)+'</div></div><button class="save" data-save="'+o.id+'" aria-pressed="false" aria-label="Save '+esc(o.name)+'">'+bookmark+'</button><div class="price">'+esc(o.price)+'</div><p>'+esc(o.summary)+'</p><div class="meta">'+esc(o.audience)+' · '+esc(timing(o))+'</div><div class="linkrow"><button class="link" data-detail="'+o.id+'">Offer details</button><a href="'+esc(o.url)+'" target="_blank" rel="noopener noreferrer" class="link">'+(expired(o)?'Official terms':'Official site')+'</a></div></article>'}
byId('featured').innerHTML=OFFERS.filter(o=>[1,2,42,41,3,4,6,11,16].includes(o.id)&&!expired(o)).map(featured).join('');
byId('future').innerHTML=OFFERS.filter(o=>o.type==='Upcoming 2027'&&!expired(o)).map(featured).join('');
byId('offerCount').textContent=OFFERS.length;
byId('categories').innerHTML=cats.map((c,i)=>'<button class="cat" data-category="'+esc(c)+'"><div class="cat-icon '+['sky','blue','violet','silver','mint','rose','peach'][i]+'"><svg viewBox="0 0 24 24">'+icons[c]+'</svg></div>'+esc(c)+'</button>').join('');
byId('category').innerHTML+=cats.map(c=>'<option>'+esc(c)+'</option>').join('');
function render(){const q=byId('query').value.toLowerCase().trim(), level=byId('level').value, cat=byId('category').value, type=byId('type').value;
const items=OFFERS.filter(o=>{let searchable=Object.values(o).join(' ').toLowerCase();return (!q||q.split(/\s+/).every(word=>searchable.includes(word)))&&(!level||(level==='all'?o.audience==='All learners':o.audience==='All learners'||o.audience.toLowerCase().includes(level)))&&(!cat||o.category===cat)&&(!type||(type==='Expired / unavailable'?expired(o):!expired(o)&&(type==='Free'?o.type.startsWith('Free'):o.type===type)))&&(!savedOnly||saved.has(o.id));});
byId('results').innerHTML=items.map(card).join('');byId('resultCount').textContent=items.length+' of '+OFFERS.length+' listings';byId('empty').hidden=items.length>0;byId('toggleSaved').setAttribute('aria-pressed',String(savedOnly));storeSave()}
function reset(){byId('query').value='';byId('level').value='';byId('category').value='';byId('type').value='';savedOnly=false;render()}
function jump(){byId('directory').scrollIntoView({behavior:'smooth'})}
function show(o){lastFocus=document.activeElement;byId('detailBody').innerHTML='<div class="mini '+o.theme+'">'+esc(o.symbol)+'</div><h2 id="detailTitle">'+esc(o.name)+'</h2>'+badge(o)+'<div class="bigprice">'+esc(o.price)+'</div><p>'+esc(o.summary)+'</p><div class="facts"><h3>Who can claim?</h3><p>'+esc(o.terms)+'</p><h3>Availability</h3><p>'+esc(timing(o))+'</p><h3>Student level</h3><p>'+esc(o.audience)+'</p></div><div class="actions"><a class="primary" href="'+esc(o.url)+'" target="_blank" rel="noopener noreferrer">'+(expired(o)?'View official terms':'Visit official provider')+'</a><a href="'+esc(o.source)+'" target="_blank" rel="noopener noreferrer">Eligibility / source</a></div><small>Checked: 24 December 2026. For current availability, price and renewal terms, confirm on the provider website. CINI FX never asks for your student ID or payment.</small>';byId('details').showModal();byId('close').focus()}
document.addEventListener('click',e=>{const d=e.target.closest('[data-detail]');if(d){show(OFFERS.find(o=>o.id===+d.dataset.detail));return}const s=e.target.closest('[data-save]');if(s){const id=+s.dataset.save;saved.has(id)?saved.delete(id):saved.add(id);if(savedOnly)render();else storeSave();return}const c=e.target.closest('[data-category]');if(c){reset();byId('category').value=c.dataset.category;render();jump();return}const n=e.target.closest('[data-nav]');if(n){e.preventDefault();reset();byId('type').value=n.dataset.nav;render();jump();return}const r=e.target.closest('[data-scroll]');if(r){byId(r.dataset.scroll).scrollBy({left:+r.dataset.dir*380,behavior:'smooth'})}});
['query','level','category','type'].forEach(i=>byId(i).addEventListener(i==='query'?'input':'change',render));
byId('searchJump').onclick=()=>{jump();byId('query').focus({preventScroll:true})};
byId('savedJump').onclick=()=>{reset();savedOnly=true;render();jump()};
byId('toggleSaved').onclick=()=>{savedOnly=!savedOnly;render()};
byId('reset').onclick=reset;byId('clearEmpty').onclick=reset;
byId('close').onclick=()=>byId('details').close();byId('details').addEventListener('click',e=>{if(e.target===byId('details'))byId('details').close()});byId('details').addEventListener('close',()=>lastFocus?.focus());
byId('archived').innerHTML=OFFERS.filter(expired).map(card).join('');
render();
