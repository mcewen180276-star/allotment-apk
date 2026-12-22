/* V4.3.4 — automatic growing windows, derived from existing inventory.
   No calendar records or inferred database links are written to storage. */
const scFields=['indoor','outdoor','transplant','harvest'];
const scActions=[['indoor','Sow indoors'],['outdoor','Sow outdoors / direct'],['transplant','Plant out'],['harvest','Potential harvest / flowering']];
const scNorm=x=>String(x??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const scTitle=p=>[p?.name,p?.variety&&scNorm(p.variety)!=='unspecified'?p.variety:''].filter(Boolean).join(' — ');
function scDates(p){return Object.fromEntries(scFields.map(k=>[k,[...new Set((Array.isArray(p?.[k])?p[k]:[]).map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=12))].sort((a,b)=>a-b)]))}
const scHas=p=>scFields.some(k=>Array.isArray(p?.[k])&&p[k].some(n=>Number.isInteger(+n)&&+n>=1&&+n<=12));
const scSig=p=>JSON.stringify(Object.values(scDates(p)));
const scAliases={
 'bell pepper':'Pepper','sweet pepper':'Pepper','capsicum':'Pepper','hot pepper':'Chilli','chili':'Chilli','chilis':'Chilli','chillies':'Chilli','chiles':'Chilli','chile':'Chilli',
 'zucchini':'Courgette','zucchinis':'Courgette','beet':'Beetroot','beets':'Beetroot','eggplant':'Aubergine','eggplants':'Aubergine','scallion':'Spring onion','scallions':'Spring onion',
 'spring onions':'Spring onion','green onion':'Spring onion','green onions':'Spring onion','salad onion':'Spring onion','salad onions':'Spring onion',
 'kidney bean':'French bean','dwarf bean':'French bean','dwarf french bean':'French bean','climbing french bean':'French bean','green bean':'French bean','string bean':'French bean',
 'fava beans':'Broad bean','broad beans':'Broad bean','runner beans':'Runner bean','french beans':'French bean','dwarf beans':'French bean','green beans':'French bean',
 'sugar snap':'Sugar snap pea','sugar snap peas':'Sugar snap pea','snow pea':'Mangetout','snow peas':'Mangetout','garden pea':'Pea','garden peas':'Pea',
 'brussel sprout':'Brussels sprout','brussels sprouts':'Brussels sprout','brussel sprouts':'Brussels sprout','swiss chard':'Chard','rainbow chard':'Chard rainbow','butternut squash':'Squash butternut','spaghetti squash':'Squash spaghetti',
 'pak choy':'Pak choi','bok choi':'Bok choy','rocket salad':'Rocket','arugula':'Rocket','sweet corn':'Sweetcorn','cherry tomato':'Tomato','plum tomato':'Tomato','beefsteak tomato':'Tomato',
 'tomatoes':'Tomato','potatoes':'Potato','seed potato':'Potato','seed potatoes':'Potato','sweet potatoes':'Sweet potato','strawberries':'Strawberry','blueberries':'Blueberry','raspberries':'Raspberry','blackberries':'Blackberry','gooseberries':'Gooseberry','cherries':'Cherry','celeries':'Celery','leaves spinach':'Spinach'
};
function scPlural(n){
 let w=n.split(' '),last=w.pop();let plural=/[^aeiou]y$/.test(last)?last.slice(0,-1)+'ies':/(s|x|ch|sh|z)$/.test(last)?last+'es':last+'s';return [...w,plural].join(' ');
}
function scContext(plants=allPlants()){
 const byId=new Map(),groups=new Map(),terms=new Map(),full=new Map(),varieties=new Map(),knownNames=new Set();
 const add=(map,key,p)=>{if(!key)return;let a=map.get(key)||[];a.push(p);map.set(key,a)};
 for(const p of plants){
  byId.set(p.id,p);
  let n=scNorm(p.name),v=scNorm(p.variety);if(!n)continue;
  if(!p.custom||scHas(p))knownNames.add(n);
  if(!scHas(p))continue;
  add(groups,n,p);
  if(v&&!['unspecified','mixed','mix','variety','standard','common'].includes(v)){add(full,n+' '+v,p);add(full,v+' '+n,p);add(varieties,v,p)}
 }
 for(const n of knownNames)terms.set(n,n);
 for(const n of knownNames){let x=scPlural(n);if(!terms.has(x))terms.set(x,n)}
 for(const [alias,target] of Object.entries(scAliases)){let n=scNorm(target);if(knownNames.has(n))terms.set(scNorm(alias),n)}
 const ordered=[...terms.keys()].sort((a,b)=>b.length-a.length||a.localeCompare(b));
 const representative=new Map();
 for(const [n,ps] of groups){
  // Choose the most common complete profile; do not combine incompatible
  // varieties into a fictional, overly long season. Prefer starter profiles.
  const base=ps.filter(p=>!p.custom);const list=base.length?base:ps;
  const freq=new Map();for(const p of list){let sig=scSig(p);if(!freq.has(sig))freq.set(sig,[]);freq.get(sig).push(p)}
  representative.set(n,[...freq.values()].sort((a,b)=>b.length-a.length)[0][0]);
 }
 return {plants,byId,groups,terms,ordered,full,varieties,representative};
}
function scUnique(ps){
 if(!ps?.length)return null;
 const exact=new Map(ps.map(p=>[scNorm(p.name)+'|'+scNorm(p.variety),p]));
 if(exact.size!==1)return null;
 return [...exact.values()][0];
}
function scLookup(text,ctx,preferred=''){
 let t=scNorm(text),pref=scNorm(preferred);if(!t)return null;
 // Quick entry stores an explicit crop before the variety separator.
 if(!pref){const first=String(text||'').split(/\s+[—–-]\s+|\s*\|\s*/)[0];if(first!==text&&ctx.terms.has(scNorm(first)))pref=scNorm(first)}
 // Ignore generic packet packaging words at the edges, not mid-variety.
 t=t.replace(/^(?:seeds?|seed packet|packet of) /,'').replace(/ (?:seeds?|seed packet|seed packets)$/,'').trim();
 const direct=ctx.terms.get(t);
 if(direct&&(!ctx.terms.get(pref)||ctx.terms.get(pref)===direct))return ctx.representative.has(direct)?{p:ctx.representative.get(direct),exact:false}:null;
 let exact=scUnique(ctx.full.get(t));if(exact&&(!ctx.terms.has(pref)||scNorm(exact.name)===ctx.terms.get(pref)))return {p:exact,exact:true};
 let crop=ctx.terms.get(pref)||ctx.terms.get(t);
 let matchTerm=crop?(ctx.terms.get(pref)?pref:t):'';
 if(!crop){
  const padded=' '+t+' ',hits=[];
  for(const term of ctx.ordered){let pos=padded.indexOf(' '+term+' ');if(pos<0)continue;let end=pos+term.length+2;
   if(hits.some(h=>pos>=h.pos&&end<=h.end))continue;
   hits.push({term,pos,end,crop:ctx.terms.get(term)});
  }
  if(hits.length&&new Set(hits.map(x=>x.crop)).size===1){crop=hits[0].crop;matchTerm=hits[0].term}
  else if(hits.length)return null; // Ambiguous multi-crop names require review.
 }
 if(crop){
  const group=ctx.groups.get(crop)||[];
  let rest=(' '+t+' ').replace(' '+matchTerm+' ',' ').trim();
  const match=scUnique(group.filter(p=>scNorm(p.variety)===rest&&rest&&!['unspecified','mixed','mix','standard','common'].includes(rest)));
  if(match)return {p:match,exact:true};
  return ctx.representative.has(crop)?{p:ctx.representative.get(crop),exact:false}:null;
 }
 exact=scUnique(ctx.varieties.get(t));return exact?{p:exact,exact:true}:null;
}
function scFromPlant(p,ctx){
 if(!p)return null;
 const label=scTitle(p)||'Unnamed plant';
 if(scHas(p)){
  const copied=!!p.inheritedFrom||String(p.informationStatus||'').toLowerCase().includes('general guidance');
  return {label,identity:'plant:'+p.id,plantId:p.id,refId:copied?p.inheritedFrom||p.id:p.id,category:p.category||'Other',crop:p.name,mode:copied?'estimate':p.custom?'plant':'variety',dates:scDates(p)};
 }
 const hit=scLookup(label,ctx,p.name);
 if(hit){
  return {label,identity:hit.exact?'plant:'+hit.p.id:'name:'+scNorm(label),plantId:p.id,refId:hit.p.id,category:hit.p.category||p.category||'Other',crop:hit.p.name,mode:hit.exact?'variety':'estimate',dates:scDates(hit.p)};
 }
 return {label,identity:'plant:'+p.id,plantId:p.id,refId:p.id,category:p.category||'Other',crop:p.name,mode:'missing',dates:scDates(null)};
}
function scFromSeed(s,ctx){
 const p=ctx.byId.get(s?.plantId),title=String(s?.title||'').trim();
 let found=scFromPlant(p,ctx);
 // A quick-add may have linked an empty placeholder. Try the original title too.
 if(!found||found.mode==='missing'){
  const hit=scLookup(title,ctx);
  if(hit)found={label:hit.exact?scTitle(hit.p):title,identity:hit.exact?'plant:'+hit.p.id:'name:'+scNorm(title),plantId:p?.id||hit.p.id,refId:hit.p.id,category:hit.p.category||'Other',crop:hit.p.name,mode:hit.exact?'variety':'estimate',dates:scDates(hit.p)};
 }
 if(!found)found={label:title||'Unnamed seeds',identity:'name:'+scNorm(title),plantId:'',refId:'',category:'Other',crop:'',mode:'missing',dates:scDates(null)};
 if(s?.calendarSchedule&&typeof s.calendarSchedule==='object'){
  const dates=scDates(s.calendarSchedule);return {...found,label:title||found.label,identity:found.identity+':manual:'+scSig(dates),mode:scHas(dates)?'manual':'manual-empty',dates};
 }
 return found;
}
function scEntries(scope='all',ctx=scContext()){
 const entries=new Map();
 const add=(r,origin,id)=>{
  if(!r)return;
  // A crop or variety can be present in inventory, growing and custom plants.
  // Merge identical schedules while retaining all origin records.
  let k=r.identity;
  let prev=entries.get(k);
  if(prev&&scSig(prev.dates)!==scSig(r.dates))k+=':'+scSig(r.dates);
  if(!entries.has(k))entries.set(k,{...r,key:k,seeds:[],growing:[],custom:[]});
  let entry=entries.get(k);if(!entry[origin].includes(id))entry[origin].push(id);
 };
 if(scope==='all'||scope==='growing')for(const g of state.growing||[]){const p=ctx.byId.get(g.plantId);if(p)add(scFromPlant(p,ctx),'growing',g.id)}
 if(scope==='all'||scope==='seeds')for(const s of state.seeds||[])add(scFromSeed(s,ctx),'seeds',s.id);
 if(scope==='all'||scope==='custom'){
  const starterIds=new Set(seedPlants.map(p=>p.id));
  for(const p of state.custom||[])if(ctx.byId.has(p.id)&&!starterIds.has(p.id))add(scFromPlant(p,ctx),'custom',p.id);
 }
 return [...entries.values()].sort((a,b)=>a.label.localeCompare(b.label));
}
const scComplete=r=>scHas(r.dates);
const scOrigin=r=>[r.seeds?.length?'Seed inventory':'',r.growing?.length?'My Growing':'',r.custom?.length?'Added plant':''].filter(Boolean).join(' · ');
function scSource(r){return r.mode==='estimate'?'Estimated from '+(r.crop||'crop type'):r.mode==='manual'?'Your seed dates':r.mode==='manual-empty'?'No dates selected by you':r.mode==='plant'?'Your plant dates':r.mode==='variety'?'Database variety dates':'Needs growing dates'}
function scScheduleHtml(r){return scActions.map(([k,label])=>'<div><b>'+esc(label)+':</b> '+esc(monthsText(r.dates[k]))+'</div>').join('')}
function scSafeKey(k){return encodeURIComponent(k).replace(/'/g,'%27')}
function scGuide(r){
 const seed=r.seeds?.[0],custom=r.custom?.[0],grow=r.growing?.[0];
 // Use data attributes rather than putting user-provided names into JS handlers.
 return '<button type="button" class="secondary" data-seed="'+esc(seed||'')+'" data-custom="'+esc(custom||'')+'" data-grow="'+esc(grow||'')+'" data-ref="'+esc(r.refId||'')+'" onclick="scOpenEntry(this.dataset)">Dates</button>';
}
function scOpenEntry(data){
 const ctx=scContext(),s=state.seeds.find(x=>x.id===data.seed),g=state.growing.find(x=>x.id===data.grow);
 let p=ctx.byId.get(data.custom||g?.plantId||data.ref),r=s?scFromSeed(s,ctx):scFromPlant(p,ctx);
 if(!r)return toast('Growing dates not found');
 openModal('<h2>'+esc(r.label)+'</h2><p class="muted">'+esc(scSource(r))+'</p><div class="card">'+scScheduleHtml(r)+'</div><p class="muted">These are approximate monthly windows for planning. Check your packet and local growing conditions.</p><div class="actions">'+(s?'<button data-id="'+esc(s.id)+'" onclick="closeModal();scEditSeedDates(this.dataset.id)">Edit seed dates</button>':'')+(r.refId?'<button class="secondary" data-id="'+esc(r.refId)+'" onclick="closeModal();showPlant(this.dataset.id)">Growing guide</button>':'')+(p?.custom?'<button class="secondary" data-id="'+esc(p.id)+'" onclick="closeModal();editPlant(this.dataset.id)">Edit plant</button>':'')+'</div>');
}
// Manual overrides remain separate from the plant catalogue and travel in the
// existing state backup. Reset returns the packet to automatic matching.
function scEditSeedDates(id){
 const s=state.seeds.find(x=>x.id===id);if(!s)return;
 const r=scFromSeed(s,scContext());
 openModal('<h2>Growing dates: '+esc(s.title||r.label)+'</h2><p class="muted">'+esc(scSource(r))+' · Select months or restore automatic dates.</p><form data-id="'+esc(id)+'" onsubmit="scSaveSeedDates(event,this.dataset.id)">'+scActions.map(([k,label])=>monthChecks(k,r.dates[k]).replace('<label>'+k+'</label>','<label>'+esc(label)+'</label>')).join('')+'<div class="actions"><button type="submit">Save my dates</button><button type="button" class="secondary" data-id="'+esc(id)+'" onclick="scResetSeedDates(this.dataset.id)">Use automatic dates</button></div></form>');
}
function scSaveSeedDates(e,id){e.preventDefault();const s=state.seeds.find(x=>x.id===id);if(!s)return;let fd=new FormData(e.target);s.calendarSchedule=scDates(Object.fromEntries(scFields.map(k=>[k,fd.getAll(k)])));save();closeModal();render();toast('Growing dates saved')}
function scResetSeedDates(id){const s=state.seeds.find(x=>x.id===id);if(!s)return;delete s.calendarSchedule;save();closeModal();render();toast('Automatic growing dates restored')}
let scScope='all';
function scEventList(m,entries,filter='all'){
 return scActions.flatMap(([k,action])=>(filter==='all'||filter===k)?entries.filter(r=>r.dates[k].includes(m)).map(r=>({name:r.label,action,plantId:r.plantId,key:k,entry:r})):[]);
}
calendarEvents=function(m){return scEventList(m,scEntries(tab==='calendar'?scScope:'all'),tab==='calendar'?calendarFilter:'all')};
function scFilterOptions(options,current){return options.map(([k,n])=>'<option value="'+esc(k)+'" '+(k===current?'selected':'')+'>'+esc(n)+'</option>').join('')}
function scMissing(entries){
 const missing=entries.filter(r=>!scComplete(r));if(!missing.length)return '';
 return '<details class="fold"><summary>Needs dates / no dates selected ('+missing.length+')</summary>'+missing.map(r=>'<div class="list-item"><div class="row between"><b>'+esc(r.label)+'</b>'+scGuide(r)+'</div><small class="muted">'+esc(scSource(r))+'</small></div>').join('')+'</details>';
}
function scNavigate(n){
 if(calendarMode==='day'){let d=new Date(calendarSelected);d.setDate(d.getDate()+n);calendarSelected=d;viewDate=new Date(d);render()}
 else changeMonth(calendarMode==='year'?12*n:n);
}
renderCalendar=function(){
 const entries=scEntries(scScope),y=viewDate.getFullYear(),m=viewDate.getMonth(),month=m+1,monthly=scEventList(month,entries,calendarFilter);
 const counts=Array.from({length:12},(_,i)=>scEventList(i+1,entries,calendarFilter).length);
 const first=(new Date(y,m,1).getDay()+6)%7,last=new Date(y,m+1,0).getDate(),cells=Array(first).fill('<div></div>');
 for(let d=1;d<=last;d++){let selected=dateISO(new Date(y,m,d))===dateISO(calendarSelected);cells.push('<button class="day '+(selected?'selected':'')+'" onclick="chooseDay('+d+')"><strong>'+d+'</strong></button>')}
 const view=calendarMode==='year'?'<div class="grid">'+counts.map((count,i)=>'<button class="secondary" onclick="viewDate=new Date('+y+','+i+',1);calendarSelected=new Date(viewDate);calendarMode=\'month\';render()">'+monthName(i+1)+'<br>'+count+' windows</button>').join('')+'</div>':calendarMode==='day'?'<label>Choose date<input type="date" value="'+dateISO(calendarSelected)+'" onchange="if(this.value){calendarSelected=new Date(this.value+\'T12:00:00\');viewDate=new Date(calendarSelected);render()}"></label>':'<div class="calendar">'+['M','T','W','T','F','S','S'].map(x=>'<div class="week">'+x+'</div>').join('')+cells.join('')+'</div><p class="muted">Selected: '+esc(calendarSelected.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}))+'</p>';
 const rows=calendarMode==='year'?'<p class="muted">Choose a month above to see its crops.</p>':scActions.map(([k,action])=>{const events=monthly.filter(e=>e.key===k);return events.length?'<details class="fold" open><summary>'+esc(action)+' ('+events.length+')</summary>'+events.map(e=>'<div class="list-item"><div class="row between"><b>'+esc(e.name)+'</b>'+scGuide(e.entry)+'</div><small class="muted">'+esc(scSource(e.entry))+' · '+esc(scOrigin(e.entry))+'</small></div>').join('')+'</details>':''}).join('')||'<p class="muted">Nothing in this growing window for your selected crops and filters.</p>';
 const succession=v4().succession.flatMap(x=>x.dates.map(d=>({date:d,name:plantName(state.growing.find(g=>g.id===x.growId)?.plantId)}))).filter(x=>calendarMode==='year'?x.date.startsWith(String(y)):calendarMode==='day'?x.date===dateISO(calendarSelected):x.date.slice(0,7)===y+'-'+String(month).padStart(2,'0'));
 return '<h2>My growing calendar</h2><div class="card"><div class="row between"><b>'+entries.filter(scComplete).length+' crops with growing dates</b><button class="secondary" onclick="go(\'seeds\')">My seeds</button></div><p class="muted">Automatically includes your seed packets, growing list and added plants. Seed calendar windows do not mean the crop is already planted.</p><div class="fields"><label>Show<select onchange="scScope=this.value;render()">'+scFilterOptions([['all','All my seeds & plants'],['seeds','Seed inventory'],['growing','My Growing'],['custom','Added plants']],scScope)+'</select></label><label>View<select onchange="calendarMode=this.value;render()">'+scFilterOptions([['month','Month'],['day','Day'],['year','Year']],calendarMode)+'</select></label><label>Action<select onchange="calendarFilter=this.value;render()">'+scFilterOptions([['all','All actions'],...scActions],calendarFilter)+'</select></label></div><div class="row between" style="margin:14px 0"><button class="secondary" onclick="scNavigate(-1)">← Previous</button><b>'+esc(calendarMode==='year'?y:monthName(month)+' '+y)+'</b><button class="secondary" onclick="scNavigate(1)">Next →</button></div>'+view+'</div><div class="card"><h3>'+(calendarMode==='year'?'Year overview':monthName(month)+' growing windows ('+monthly.length+')')+'</h3>'+rows+'</div>'+scMissing(entries)+'<div class="card"><h3>Scheduled succession sowings</h3>'+(succession.map(x=>'<div class="list-item">'+esc(x.date)+' · '+esc(x.name)+'</div>').join('')||'<p class="muted">No succession sowings scheduled in this view.</p>')+'</div><div class="note">Monthly windows are approximate UK guidance, not precise daily tasks or guaranteed harvest dates. Check your seed packet, local frost, soil and weather before sowing or planting out.</div>';
};
// Preserve previously checked growing-list work by retaining its task keys.
taskPlantItems=function(month){
 const entries=scEntries();return scEventList(month,entries).map(e=>{const r=e.entry;return {key:(r.growing[0]||'auto-'+scSafeKey(r.key))+':'+e.key,title:e.action+': '+r.label+(r.mode==='estimate'?' (estimated)':'')}});
};
const scOldTasks=renderTasks;
renderTasks=function(){return scOldTasks().replace('Generated from My Growing and approximate monthly sowing/harvest windows.','Generated from your seeds, growing list and added plants using approximate monthly windows.').replace('Add varieties to My Growing to see their jobs here.','No growing windows for your seeds and plants this month.')};
const scOldGrowing=renderGrowing;
renderGrowing=function(){return scOldGrowing().replace('Only plants in this list appear in your personal growing calendar.','Your growing calendar also includes seeds and added plants automatically.')};
const scOldHome=renderHome;
renderHome=function(){return scOldHome().replace('Add varieties to My Growing','Add seeds or plants').replace('Add plants to My Growing to populate your personal calendar.','Add seeds or plants to populate your calendar.')};
const scOldSeedRender=renderSeeds;
renderSeeds=function(){
 const ctx=scContext(),profiles=new Map(state.seeds.map(s=>[String(s.id),scFromSeed(s,ctx)]));
 let ready=[...profiles.values()].filter(scComplete).length,est=[...profiles.values()].filter(r=>r.mode==='estimate').length;
 const summary='<div class="card"><div class="row between"><b>Automatic growing calendar</b><button class="secondary" onclick="scScope=\'seeds\';go(\'calendar\')">View calendar</button></div><p class="muted">'+ready+' of '+profiles.size+' packets have growing dates · '+est+' crop-type estimates · '+(profiles.size-ready)+' without dates.</p></div>';
 return summary+scOldSeedRender().replace(/(<div class="actions"><button onclick="editSeed\('([^']+)'\)">✏️ Edit<\/button>)/g,(all,start,id)=>{
  const r=profiles.get(id);if(!r)return all;
  return '<details class="fold"><summary>Growing dates · '+esc(scSource(r))+'</summary><div class="list-item">'+scScheduleHtml(r)+'</div><button class="secondary" data-id="'+esc(id)+'" onclick="scEditSeedDates(this.dataset.id)">Edit growing dates</button></details>'+start;
 });
};
const scOldEditSeed=editSeed;
editSeed=function(id){
 scOldEditSeed(id);const form=$('modalbody')?.querySelector('form');if(!form)return;
 const current=state.seeds.find(s=>s.id===id),box=document.createElement('div');box.className='note';
 const submit=form.querySelector('button[type="submit"]');form.insertBefore(box,submit);
 const update=()=>{
  let fd=new FormData(form),title=String(fd.get('title')||''),plantId=String(fd.get('plantId')||''),name=String(fd.get('v452Group')||fd.get('newPlant')||''),variety=String(fd.get('v452Group')?fd.get('v452Variety')||'':fd.get('newVariety')||'');
  let ctx=scContext(),r;
  if(name){let exact=scUnique(ctx.full.get(scNorm(name+' '+variety)));r=exact?scFromPlant(exact,ctx):scFromPlant({id:'preview',name,variety},ctx)}
  else r=scFromSeed({title,plantId},ctx);
  if(current?.calendarSchedule)r={...r,dates:scDates(current.calendarSchedule),mode:scHas(current.calendarSchedule)?'manual':'manual-empty'};
  box.innerHTML='<b>Automatic growing calendar</b><p class="muted">'+esc(scSource(r))+'</p>'+scScheduleHtml(r)+'<p class="muted">Dates follow this packet automatically. You can customise them after saving.</p>';
 };
 form.addEventListener('input',update);form.addEventListener('change',update);update();
};
const scOldEditPlant=editPlant;
editPlant=function(id){
 scOldEditPlant(id);const f=$('plantform');if(!f)return;
 const box=document.createElement('div');box.className='note';f.insertBefore(box,f.querySelector('.months')?.previousElementSibling||f.firstChild);
 const update=()=>{let d=new FormData(f),draft={id:id||'preview',name:String(d.get('name')||''),variety:String(d.get('variety')||''),custom:true,...scDates(Object.fromEntries(scFields.map(k=>[k,d.getAll(k)])))},r=scFromPlant(draft,scContext());
  box.innerHTML='<b>Growing calendar: '+esc(scSource(r))+'</b><p class="muted">Leave all months blank to use matching crop dates automatically, or tick your own months below. Your selected dates always take priority.</p>'+(!scHas(draft)?scScheduleHtml(r):'');
 };
 f.addEventListener('input',update);f.addEventListener('change',update);update();
};
const scOldShowPlant=showPlant;
showPlant=function(id){
 scOldShowPlant(id);const p=getPlant(id),modal=$('modalbody');if(!p||!modal)return;
 if(!scHas(p)){const r=scFromPlant(p,scContext());if(scComplete(r)){const box=document.createElement('div');box.className='note';box.innerHTML='<b>Automatic calendar · '+esc(scSource(r))+'</b>'+scScheduleHtml(r);modal.insertBefore(box,modal.children[1]||null)}}
};
// Weekly assistant uses the same records, labels and dates as the calendar.
smartPlants=function(){
 const ctx=scContext();
 const list=smartScope==='all'?ctx.plants.map(p=>({...scFromPlant(p,ctx),key:'plant:'+p.id,seeds:[],growing:[],custom:p.custom?[p.id]:[]})):scEntries(smartScope==='owned'?'all':smartScope,ctx);
 return list.filter(r=>r&&(smartCategory==='All'||r.category===smartCategory));
};
smartSection=function(title,key,plants){
 const months=smartMonths(),matches=plants.filter(p=>p.dates[key].some(m=>months.includes(m)));
 return '<details class="card"><summary><b>'+esc(title)+' · '+matches.length+'</b></summary>'+matches.slice(0,250).map(r=>{
  const id=r.key.startsWith('plant:')&&!r.key.includes(':manual:')?r.key.slice(6):scSafeKey(r.key);
  return '<div class="list-item" style="display:flex;gap:8px;align-items:center"><div style="flex:1">'+smartCheck(smartWeek()+key+id,title+': '+r.label)+'<small class="muted">'+esc(monthsText(r.dates[key]))+' · '+esc(scSource(r))+'</small></div>'+scGuide(r)+'</div>';
 }).join('')+(matches.length?'':'<p class="muted">No matching growing windows.</p>')+(matches.length>250?'<p>Showing first 250; narrow the filters.</p>':'')+'</details>';
};
