/* Restored V4.2.2 AI assistant and background alert settings. */

function smartOpen(){toast('AI assistant could not load. Reopen the app and try again.')}
function smartVoiceResult(t){if($('smartText'))$('smartText').value+=($('smartText').value?' ':'')+t}
async function smartPhoto(f){let img=await createImageBitmap(f),c=document.createElement('canvas'),r=Math.min(1,1400/Math.max(img.width,img.height));c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();return {inlineData:{mimeType:'image/jpeg',data:c.toDataURL('image/jpeg',.8).split(',')[1]}}}
async function smartAnalyse(){toast('AI assistant could not load.')}
function smartSeedReview(){toast('AI assistant could not load.')}

const weatherRenderSettings=renderSettings;renderSettings=function(){if(!window.AllotmentAndroid?.weatherSettings)return weatherRenderSettings();let p=JSON.parse(AllotmentAndroid.weatherSettings());return `<div class="card"><h3>Weather notifications</h3><p>Checks every three hours when Android allows background work. Alerts cover today and tomorrow.</p><label><input type="checkbox" id="wxEnabled" ${p.enabled?'checked':''}> Enable weather alerts</label>${[['frost','Frost risk (°C)'],['wind','Wind gusts (mph)'],['rain','Daily rain (mm)'],['heat','Heat (°C)']].map(([k,l])=>`<label><input type="checkbox" id="wx${k}On" ${p[k+'On']?'checked':''}> ${l}<input type="number" id="wx${k}" value="${p[k]}"></label>`).join('')}<button onclick="weatherSaveUI()">Save weather alerts</button> <button onclick="AllotmentAndroid.weatherTest()">Test notification</button><p>${esc(p.status)}</p><p>Background alerts use Open-Meteo independently of your dashboard weather provider. These are not official Met Office warnings. Internet and notification permission required.</p></div>`+weatherRenderSettings()};
function weatherSaveUI(){let p={enabled:$('wxEnabled').checked};for(let k of ['frost','wind','rain','heat']){p[k+'On']=$('wx'+k+'On').checked;p[k]=Number($('wx'+k).value);if(!$('wx'+k).value||!Number.isFinite(p[k]))return toast('Enter valid thresholds')}weatherLocationUI();AllotmentAndroid.weatherSave(JSON.stringify(p));toast('Weather settings submitted')}
function weatherLocationUI(){let el=$('topLocation');if(el&&window.AllotmentAndroid?.weatherLocation)AllotmentAndroid.weatherLocation(el.value,el.selectedOptions[0].textContent)}

const restoredWeatherTop=topWeather;
topWeather=function(force){weatherLocationUI();return restoredWeatherTop(force)};
const assistantButton=document.createElement('button');
assistantButton.type='button';assistantButton.textContent='🎙 AI assistant';assistantButton.onclick=smartOpen;
document.querySelector('.wxline')?.append(assistantButton);
