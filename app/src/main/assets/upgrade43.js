/* V4.3: searchable long selects; the original select remains the form's data source. */
(() => {
  const widgets=new WeakMap(),recent=new Map();
  let active=null, entries=[], limit=80, opener=null;
  const dlg=document.createElement('dialog');
  dlg.id='searchPicker';dlg.setAttribute('aria-labelledby','searchPickerTitle');
  dlg.innerHTML='<div class="sp-head"><h3 id="searchPickerTitle">Choose an option</h3><button type="button" class="secondary" id="spClose">Close</button></div><input id="spQuery" type="search" autocomplete="off" placeholder="Search name or variety…" aria-label="Search options"><div id="spCount" role="status" class="muted"></div><div id="spResults"></div>';
  document.body.appendChild(dlg);
  const query=$('spQuery'), result=$('spResults');
  const normalize=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const fieldKey=s=>s.id||s.name||s.getAttribute('aria-label')||s.getAttribute('onchange')||'choices';
  function eligible(s){return !s.multiple && s.size<=1 && !s.disabled && (s.options.length>=8 || /plant|variet|bed|grow|seed|plot/i.test(fieldKey(s))) && s.options.length>0}
  function sync(s){
    let w=widgets.get(s);
    if(!eligible(s)){if(w){w.remove();widgets.delete(s);s.classList.remove('sp-original');s.removeAttribute('tabindex')}return}
    if(!w||!w.isConnected){
      w=document.createElement('button');w.type='button';w.className='sp-trigger';w.setAttribute('aria-haspopup','dialog');
      w.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();open(s,w)});
      s.before(w);widgets.set(s,w);s.classList.add('sp-original');s.tabIndex=-1;
    }
    let label=s.options[s.selectedIndex]?.textContent?.trim()||'Choose…';
    if(w.textContent!==label)w.textContent=label;
    w.setAttribute('aria-label','Search choices: '+label);
    w.disabled=s.disabled;
  }
  function open(s,w){
    if(!s.isConnected||s.disabled)return;
    active=s;opener=w;limit=80;query.value='';
    entries=Array.from(s.options).map((o,i)=>({i,value:o.value,label:o.textContent.trim(),disabled:o.disabled||o.parentElement?.disabled===true}));
    $('searchPickerTitle').textContent=s.getAttribute('aria-label')||'Choose an option';
    draw();if(!dlg.open)dlg.showModal();query.focus();query.select();
  }
  function item(e,container){
    let b=document.createElement('button');b.type='button';b.className='sp-option';b.disabled=e.disabled;b.textContent=e.label||'None';
    if(e.i===active.selectedIndex){b.classList.add('sp-selected');b.setAttribute('aria-current','true')}
    b.onclick=()=>choose(e.i);container.appendChild(b);
  }
  function draw(){
    if(!active)return;
    let words=normalize(query.value).split(/\s+/).filter(Boolean),matched=entries.filter(e=>words.every(v=>normalize(e.label).includes(v)));
    let sorted=matched.slice().sort((a,b)=>!a.value&&b.value?-1:a.value&&!b.value?1:a.label.localeCompare(b.label,'en-GB',{numeric:true,sensitivity:'base'}));
    result.replaceChildren();
    if(!words.length){
      let rs=(recent.get(fieldKey(active))||[]).map(v=>entries.find(e=>e.value===v&&!e.disabled)).filter(Boolean);
      if(rs.length){let heading=document.createElement('p');heading.className='sp-caption';heading.textContent='Recently used';result.append(heading);rs.forEach(e=>item(e,result));sorted=sorted.filter(e=>!rs.some(r=>r.i===e.i))}
    }
    $('spCount').textContent=matched.length+' matching options';
    sorted.slice(0,limit).forEach(e=>item(e,result));
    if(!matched.length){let p=document.createElement('p');p.textContent='No matches. Try a shorter search.';result.append(p)}
    if(sorted.length>limit){let b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='Show more ('+(sorted.length-limit)+' remaining)';b.onclick=()=>{limit+=80;draw()};result.append(b)}
  }
  function choose(i){
    let s=active;if(!s||!s.isConnected||!s.options[i]||entries.find(e=>e.i===i)?.disabled)return;
    let v=s.options[i].value,k=fieldKey(s);
    if(v)recent.set(k,[v,...(recent.get(k)||[]).filter(x=>x!==v)].slice(0,5));
    let changed=s.selectedIndex!==i;s.selectedIndex=i;
    dlg.close();if(changed){s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}if(s.isConnected)sync(s);
  }
  query.oninput=()=>{limit=80;draw();result.scrollTop=0};
  query.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();let b=result.querySelector('.sp-option:not(:disabled)');if(b)b.click()}else if(e.key==='ArrowDown'){e.preventDefault();result.querySelector('.sp-option:not(:disabled)')?.focus()}};
  $('spClose').onclick=()=>dlg.close();
  dlg.addEventListener('close',()=>{if(opener?.isConnected)opener.focus();active=null;opener=null});
  document.addEventListener('change',e=>{if(e.target instanceof HTMLSelectElement)sync(e.target)},true);
  document.addEventListener('invalid',e=>{let s=e.target;if(s instanceof HTMLSelectElement&&widgets.has(s)){e.preventDefault();open(s,widgets.get(s))}},true);
  const pending=new Set();let scheduled=false;
  function queue(s){pending.add(s);if(!scheduled){scheduled=true;queueMicrotask(()=>{scheduled=false;for(let x of pending)if(x.isConnected)sync(x);pending.clear()})}}
  const observer=new MutationObserver(records=>{for(let r of records){
    if(r.target instanceof HTMLSelectElement)queue(r.target);
    else if(r.target instanceof Element&&r.target.matches('option,optgroup')){let s=r.target.closest('select');if(s)queue(s)}
    for(let n of r.addedNodes)if(n instanceof Element){if(n.matches('select'))queue(n);else if(!n.matches('option,optgroup'))n.querySelectorAll('select').forEach(queue)}
  }});
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','selected','label']});
  document.querySelectorAll('select').forEach(sync);
})();

/* Weather DataHub: credential is held by Android, not the garden backup. */
const wxProviderKey='allotment-weather-provider-v43',wxLocationKey='allotment-weather-location-v43';
function wxHasKey(){try{return !!window.AllotmentAndroid?.hasMetOfficeKey?.()}catch(e){return false}}
function wxProvider(){return localStorage.getItem(wxProviderKey)==='open'?'open':wxHasKey()?'met':'open'}
function wxLabel(p){return p==='met'?'Met Office':'Open-Meteo'}
const wxPending=new Map();
window.metOfficeResult=function(id,status,body){let p=wxPending.get(id);if(!p)return;wxPending.delete(id);clearTimeout(p.timer);if(status===200){try{p.resolve(JSON.parse(body))}catch(e){p.reject(Error('Invalid forecast response'))}}else p.reject(Error(status===401||status===403?'Check API key and Global Daily Spot subscription':status===429?'Daily API limit reached':status===0?'Connection unavailable':'Met Office HTTP '+status))};
let wxSequence=0;
function wxNative(lat,lon){return new Promise((resolve,reject)=>{let id=++wxSequence,timer=setTimeout(()=>{wxPending.delete(id);reject(Error('Forecast request timed out'))},26000);wxPending.set(id,{resolve,reject,timer});try{AllotmentAndroid.requestMetOffice(id,lat,lon)}catch(e){clearTimeout(timer);wxPending.delete(id);reject(Error('Met Office requires the updated Android app'))}})}
const wxNumber=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
const wxRound=x=>x===null?null:Math.round(x*10)/10;
function wxMax(...v){let a=v.map(wxNumber).filter(x=>x!==null);return a.length?Math.max(...a):null}
function wxMetDays(j,from=today()){
  let ts=j?.features?.[0]?.properties?.timeSeries;
  if(!Array.isArray(ts))throw Error('No Met Office forecast returned');
  return ts.map(x=>({date:String(x.time||'').slice(0,10),min:wxRound(wxNumber(x.nightMinScreenTemperature)),max:wxRound(wxNumber(x.dayMaxScreenTemperature)),rain:null,rainChance:wxMax(x.dayProbabilityOfRain,x.nightProbabilityOfRain),precipChance:wxMax(x.dayProbabilityOfPrecipitation,x.nightProbabilityOfPrecipitation),wind:wxNumber(x.midday10MWindSpeed),gust:wxMax(x.midday10MWindGust,x.midnight10MWindGust)}))
    .filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.date)&&d.date>=from).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5);
}
function wxOpenDays(j){let d=j.daily;if(!Array.isArray(d?.time))throw Error('No forecast returned');return d.time.map((date,i)=>({date,min:wxNumber(d.temperature_2m_min?.[i]),max:wxNumber(d.temperature_2m_max?.[i]),rain:wxNumber(d.precipitation_sum?.[i]),rainChance:null,precipChance:wxNumber(d.precipitation_probability_max?.[i]),wind:wxNumber(d.wind_speed_10m_max?.[i]),gust:wxNumber(d.wind_gusts_10m_max?.[i])})).slice(0,5)}
function wxMatching(w,loc,provider){return w&&w.loc===loc&&(w.provider||'open')===provider&&Array.isArray(w.days)&&w.days.length}
const wxOldRead=topRead;
topRead=function(){let w=wxOldRead(),loc=$('topLocation')?.value;return wxMatching(w,loc,wxProvider())?w:null};
function wxFmt(n,suffix=''){return Number.isFinite(n)?Math.round(n*10)/10+suffix:'—'}
function wxRisk(d){return Number.isFinite(d.min)?d.min<=0?'frost':d.min<=2?'cold':'':'unknown'}
function wxAdvice(w){
  if(!w||Date.now()-w.at>6*3600000||!w.days.some(d=>d.date>=today()))return 'Forecast unavailable or stale; check weather and soil before planting.';
  const days=w.days.filter(d=>d.date>=today()),a=[];
  if(days.some(d=>Number.isFinite(d.min)&&d.min<=2))a.push('Cold or frost possible: protect tender crops and seedlings.');
  if(days.some(d=>Number.isFinite(d.gust)&&d.gust>=15))a.push('Strong gusts possible: secure fleece, covers and greenhouse doors.');
  if(days.some(d=>Number.isFinite(d.rain)&&d.rain>=8||Number.isFinite(d.rainChance)&&d.rainChance>=70))a.push('Wet weather likely: check drainage and avoid working saturated soil.');
  if(!a.length)a.push('Check soil moisture, local frost pockets and seed packet instructions.');
  return a.join(' ');
}
function wxUpdateAdvice(){let el=$('smartWeatherAdvice');if(el)el.textContent=wxAdvice(topRead())}
topPaint=function(w){
  $('topForecast').innerHTML=w.days.filter(d=>d.date>=today()).slice(0,5).map(d=>{let risk=wxRisk(d),chance=Number.isFinite(d.rainChance)?wxFmt(d.rainChance,'% rain'):Number.isFinite(d.precipChance)?wxFmt(d.precipChance,'% precip.'):'';return '<div class="wxday '+risk+'"><b>'+esc(new Date(d.date+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric'}))+'</b><span>'+wxFmt(d.min,'°')+' / '+wxFmt(d.max,'°')+'</span><span>'+ (Number.isFinite(d.rain)?'💧 '+wxFmt(d.rain,' mm'):chance?'💧 '+chance:'Rain —')+'</span><span>'+ (Number.isFinite(d.gust)?'Gust '+Math.round(d.gust*2.237)+' mph':Number.isFinite(d.wind)?'Wind '+Math.round(d.wind*2.237)+' mph':'Wind —')+'</span><b>'+({frost:'Frost risk',cold:'Cold risk',unknown:'Temp unknown'}[risk]||'Air > 2°C')+'</b></div>'}).join('');
  $('topWeatherStatus').textContent=wxLabel(w.provider||'open')+' · updated '+new Date(w.at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  wxUpdateAdvice();
};
topWeather=async function(force=false){
  let loc=$('topLocation').value,provider=wxProvider(),old=topRead(),id=++topRequest;
  localStorage.setItem(wxLocationKey,loc);
  if(old){topPaint(old);if(!force&&Date.now()-old.at<1800000&&old.days.some(d=>d.date===today()))return}else{$('topForecast').replaceChildren();wxUpdateAdvice()}
  $('topWeatherStatus').textContent='Updating '+wxLabel(provider)+'…';
  try{
    let [lat,lon]=loc.split(','),days;
    if(provider==='met')days=wxMetDays(await wxNative(lat,lon));
    else {let c=new AbortController(),timer=setTimeout(()=>c.abort(),16000);try{let r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&daily=temperature_2m_min,temperature_2m_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max&wind_speed_unit=ms&timezone=Europe%2FLondon&forecast_days=5',{signal:c.signal});if(!r.ok)throw Error('Weather service unavailable');days=wxOpenDays(await r.json())}finally{clearTimeout(timer)}}
    if(!days.length||!days.some(d=>Number.isFinite(d.min)||Number.isFinite(d.max)))throw Error('Forecast temperatures unavailable');
    if(id!==topRequest)return;let w={loc,provider,at:Date.now(),days};try{localStorage.setItem(topWeatherKey,JSON.stringify(w))}catch(e){}topPaint(w);
  }catch(e){if(id!==topRequest)return;$('topWeatherStatus').textContent=wxLabel(provider)+' · '+(old?'cached forecast · ':'forecast unavailable · ')+(provider==='met'?e.message:'refresh to retry');wxUpdateAdvice()}
};
function wxSettings(){
 const active=wxProvider(),configured=wxHasKey();
 return '<div class="card"><h2>Weather provider</h2><p>Current source: <b>'+wxLabel(active)+'</b></p><p>Connect your personal Met Office Weather DataHub key (Global Daily Spot free plan). No key is included in the project or gardening backup.</p><a href="https://datahub.metoffice.gov.uk/" target="_blank" rel="noopener">Open Met Office DataHub ↗</a><label>Met Office API key<input type="password" autocomplete="off" id="wxKeyInput" placeholder="'+(configured?'Key saved — enter to replace':'Paste API key')+'"></label><button onclick="wxSaveKey()">Save & use Met Office</button> '+(configured?'<button class="secondary" onclick="wxUse(\'met\')">Use saved Met Office key</button> <button class="secondary" onclick="wxClearKey()">Remove key</button> ':'')+'<button class="secondary" onclick="wxUse(\'open\')">Use Open-Meteo</button><p class="muted">Met Office daily data shows probability of rain/precipitation, rather than an invented rainfall total. Wind and frost guidance is based on the forecast, not official severe-weather alerts.</p><a href="https://weather.metoffice.gov.uk/warnings-and-advice/uk-warnings" target="_blank" rel="noopener">Official Met Office warnings ↗</a></div>'
}
function wxSaveKey(){let el=$('wxKeyInput'),key=el.value.trim();if(!key||key.length>512||/\s/.test(key))return toast('Paste a valid API key without spaces');if(!window.AllotmentAndroid?.setMetOfficeKey)return toast('Met Office key setup requires the Android app');try{AllotmentAndroid.setMetOfficeKey(key);el.value='';wxUse('met')}catch(e){toast('Could not save API key')}}
function wxClearKey(){if(!confirm('Remove the saved Met Office key from this device?'))return;AllotmentAndroid.setMetOfficeKey('');wxUse('open')}
function wxUse(provider){if(provider==='met'&&!wxHasKey())return toast('Add your Met Office key first');localStorage.setItem(wxProviderKey,provider);render();topWeather(true)}
const wxOldSettings=renderSettings;renderSettings=function(){return wxSettings()+wxOldSettings()};
const wxLine=document.querySelector('.wxline'),wxBtn=document.createElement('button');wxBtn.type='button';wxBtn.textContent='Weather settings';wxBtn.onclick=()=>go('settings');wxLine.append(wxBtn);
const wxInit=init;init=async function(){let loc=localStorage.getItem(wxLocationKey)||wxOldRead()?.loc;if(loc&&Array.from($('topLocation').options).some(o=>o.value===loc))$('topLocation').value=loc;await wxInit()};
