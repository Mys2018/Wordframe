(async function(){
let account=null,remoteProgress=null;
if(document.querySelector('meta[name="wordframe-accounts"]')){
  const get=async()=>{const r=await fetch('/api/account/me',{cache:'no-store'});if(!r.ok)throw Error('Не удалось связаться с сервером');return r.json()};
  let result;
  try{result=await get()}catch{document.body.innerHTML='<main class="panel sidebox">Не удалось связаться с сервером. Обнови страницу.</main>';return}
  if(!result.user){
    const overlay=document.createElement('div');overlay.className='account-overlay';
    overlay.innerHTML='<section class="account-panel"><span class="account-brand">Wordframe</span><h1>Английский в контексте</h1><p>Войди, чтобы продолжить обучение на любом устройстве.</p><div class="account-tabs"><button type="button" data-tab="login" aria-pressed="true">Вход</button><button type="button" data-tab="register" aria-pressed="false">Регистрация</button></div><form class="account-form"><label>Логин<input name="name" autocomplete="username" required minlength="3" maxlength="32" placeholder="Латинские буквы и цифры"></label><label>Пароль<input name="password" type="password" autocomplete="current-password" required minlength="10" maxlength="128"></label><p class="account-error" role="alert"></p><button class="primary" type="submit">Войти</button></form></section>';
    document.body.append(overlay);
    result=await new Promise(resolve=>{
      let mode='login';const form=overlay.querySelector('form'),error=overlay.querySelector('.account-error');
      overlay.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>{mode=btn.dataset.tab;overlay.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));form.elements.password.autocomplete=mode==='login'?'current-password':'new-password';form.querySelector('[type=submit]').textContent=mode==='login'?'Войти':'Создать аккаунт';error.textContent=''});
      form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;error.textContent='';try{const response=await fetch('/api/account/'+mode,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});const data=await response.json();if(!response.ok)throw Error(data.error||'Ошибка входа');overlay.remove();resolve(data)}catch(e){error.textContent=e.message||'Нет связи с сервером.'}finally{button.disabled=false}};
    });
  }
  account=result.user;remoteProgress=result.progress;
  const exit=document.createElement('button');exit.className='account-logout nav-icon';exit.setAttribute('aria-label','Выйти из аккаунта '+account.name);exit.title='Выйти из аккаунта';exit.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17v3H4V4h6v3M14 8l4 4-4 4M8 12h10"/></svg><span class="nav-icon-label">Выйти</span>'; exit.onclick=async()=>{await fetch('/api/account/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});location.reload()};document.querySelector('#main-nav').append(exit);
}
const paths={
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
moon:'<path d="M20.9 13a8.5 8.5 0 0 1-9.9-9.9A8.5 8.5 0 1 0 20.9 13Z"/>',
arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
cards:'<rect x="6" y="4" width="14" height="17" rx="2"/><path d="M3 7v12a2 2 0 0 0 2 2h11"/>',
translate:'<path d="M3 5h12M9 3v2c0 5-2 8-6 10m2-6c1 3 4 5 8 6m2 5 3-8 3 8m-5-2h4"/>',
pencil:'<path d="m4 20 4-.8L19 8a2 2 0 0 0-3-3L5 16l-1 4ZM14 7l3 3"/>',
infinity:'<path d="M12 12c-2.5-4-4-5-6-5a4 4 0 0 0 0 8c2 0 3.5-1 6-5m0 2c2.5 4 4 5 6 5a4 4 0 0 0 0-8c-2 0-3.5 1-6 5"/>',
spark:'<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>',
settings:'<path d="m10 3-.6 2.1-1.6.9-2.1-.6-2 3.4 1.5 1.6v3.2l-1.5 1.6 2 3.4 2.1-.6 1.6.9.6 2.1h4l.6-2.1 1.6-.9 2.1.6 2-3.4-1.5-1.6v-3.2l1.5-1.6-2-3.4-2.1.6-1.6-.9L14 3Z"/><circle cx="12" cy="12" r="3"/>',
refresh:'<path d="M20 5v5h-5M4 19v-5h5M4.6 9a8 8 0 0 1 13.2-3L20 10M4 14l2.2 4a8 8 0 0 0 13.2-3"/>',
layers:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
book:'<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14"/>',
chart:'<path d="M4 4v16h17M8 16v-5m5 5V6m5 10v-8"/>',
globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
volume:'<path d="M4 9h4l5-4v14l-5-4H4zM16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',
flag:'<path d="M5 21V4m0 1c5-5 9 5 15 0v11c-6 5-10-5-15 0"/>',
save:'<path d="M6 4h12v17l-6-4-6 4z"/>',goal:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
bulb:'<path d="M9 18h6m-5 3h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 2H9s0-1-1-2z"/>',
brain:'<path d="M9.5 4.5a3.5 3.5 0 0 0-3.4 2.7A3.2 3.2 0 0 0 4 10.3c0 1.2.6 2.2 1.6 2.8A3.3 3.3 0 0 0 8.2 19c1.5 0 2.8-.8 3.3-2V6.5A2 2 0 0 0 9.5 4.5Zm5 0a3.5 3.5 0 0 1 3.4 2.7 3.2 3.2 0 0 1 2.1 3.1c0 1.2-.6 2.2-1.6 2.8a3.3 3.3 0 0 1-2.6 5.9c-1.5 0-2.8-.8-3.3-2V6.5a2 2 0 0 1 2-2Z"/>',
check:'<path d="m4 12 5 5L20 6"/>',cross:'<path d="m6 6 12 12M6 18 18 6"/>',repeat:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',skip:'<path d="m5 5 10 7-10 7zM19 5v14"/>'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
document.querySelectorAll('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i));
const bank=new Map(words.map(w=>[w.id,w]));
const topicsById=new Map(grammarTopics.map(topic=>[topic.id,topic]));
const topicsByGroup=new Map();
for(const topic of grammarTopics){
  if(!topicsByGroup.has(topic.group))topicsByGroup.set(topic.group,[]);
  topicsByGroup.get(topic.group).push(topic);
}
const gapBank=new Map(grammarTopics.flatMap(topic=>topic.exercises.map(exercise=>[exercise.id,{...exercise,topic}])));
const modeLabels=new Map([['en-ru','EN → RU'],['ru-en','RU → EN'],['gap','Пропуски'],['flash','Карточки'],['listen','Аудирование']]);
const mixedTopics='all-topics';
const gameCollection='Casualties Unknown', allLevels='all-levels', allParts='all';
const levels=[...Object.keys(source),'C1'], key=account?'wf-english-v1:user:'+account.id:'wf-english-v1';
const levelLabels=new Map([[allLevels,'Все уровни'],...levels.map(level=>[level,level]),[gameCollection,gameCollection]]);
const partLabels=new Map([
  [allParts,'Все части речи'],['phrasal','Фразовые глаголы'],['verb','Глаголы'],['noun','Существительные'],
  ['adj','Прилагательные'],['adv','Наречия'],['prep','Предлоги'],['conj','Союзы'],['det','Определители']
]);
let state;if(account&&remoteProgress){state=remoteProgress;try{if(localStorage.getItem(key+':pending')&&confirm('Есть несохранённые на сервере изменения с этого устройства. Использовать их вместо серверного прогресса?'))state=JSON.parse(localStorage.getItem(key))||state}catch{}}else try{state=JSON.parse(localStorage.getItem(key))}catch{}
if(account&&!state&&!remoteProgress){try{const old=localStorage.getItem('wf-english-v1');if(old&&confirm('Перенести сохранённый в этом браузере прогресс в аккаунт?'))state=JSON.parse(old)}catch{}}
state=Object.assign({level:'A2',part:allParts,mode:'en-ru',answerFormat:'choice',gapTopic:mixedTopics,saved:[],sessions:{},records:{},days:{},review:null,
  aiCards:[],aiDeckIds:[],activeAiDeck:false,gapCount:6,infinite:false,sentenceStyle:'standard',aiTheme:'',dailyReview:null,
  dailyGoal:10,speechRate:0.9,customAliases:{},thinkingDone:{},thinkingMode:'en2en',thinkingLevel:allLevels,thinkingEnFormat:'choice'},state||{});
if(!['standard','complex'].includes(state.sentenceStyle))state.sentenceStyle='standard';
if(typeof state.aiTheme!=='string')state.aiTheme='';else state.aiTheme=state.aiTheme.slice(0,200);
if(Array.isArray(state.thinkingDone)){state.thinkingDone=Object.fromEntries(state.thinkingDone.filter(v=>typeof v==='string'&&v).map(id=>[id,1]))}
else if(!state.thinkingDone||typeof state.thinkingDone!=='object'){state.thinkingDone={}}
if(!['en2en','situation','frame'].includes(state.thinkingMode))state.thinkingMode='en2en';
if(![allLevels,'A2','B1','B2','C1'].includes(state.thinkingLevel))state.thinkingLevel=allLevels;
if(!['choice','typed'].includes(state.thinkingEnFormat))state.thinkingEnFormat='choice';
const activeTheme=()=>state.aiTheme.trim();
const aiThemePresets=['Аэропорт','Кафе','Работа','Путешествия','Повседневность'];
const aiThemePresetsHtml=()=>'<div class="ai-theme-presets" role="group" aria-label="Быстрые темы">'+aiThemePresets.map(preset=>'<button type="button" data-act="ai-theme-preset" data-val="'+preset+'" aria-pressed="'+(activeTheme().toLowerCase()===preset.toLowerCase())+'">'+preset+'</button>').join('')+'</div>';
if(!Array.isArray(state.aiGapHistory))state.aiGapHistory=[];
if(!Number.isInteger(state.gapCount)||state.gapCount<1||state.gapCount>20)state.gapCount=6;
if(![10,20,30,50].includes(state.dailyGoal))state.dailyGoal=10;
if(![0.68,0.9].includes(state.speechRate))state.speechRate=0.9;
if(!state.customAliases||typeof state.customAliases!=='object'||Array.isArray(state.customAliases))state.customAliases={};
// Older AI decks only recorded a part of speech for the most recent batch.
const legacyPhrasalOptions=new Map();
const verbHeads=new Set(words.filter(card=>card.part==='verb').map(card=>card.word.toLowerCase().split(' ')[0]));
const lastPhrasalIds=new Set(state.aiDeckFilter?.part==='phrasal'?state.aiDeckIds:[]);
function olderAiOptions(card,phrasalBatch){
  if(card.phrasal!==undefined||!looksPhrasal(card.word))return;
  if(phrasalBatch||card.legacyPhrasal||verbHeads.has(card.word.toLowerCase().split(' ')[0]))return phrasalOptions(card,words);
}
for(const card of state.aiCards){
  bank.set(card.id,card);
  const options=olderAiOptions(card,lastPhrasalIds.has(card.id));
  if(options){
    card.legacyPhrasal=true;
    legacyPhrasalOptions.set(card.id,options);
  }
}
if(!levelLabels.has(state.level))state.level='A2';
if(!partLabels.has(state.part))state.part=allParts;
if(!modeLabels.has(state.mode))state.mode='en-ru';
const isTranslationMode=mode=>mode==='en-ru'||mode==='ru-en';
if(state.answerFormat!=='typed')state.answerFormat='choice';
if(isTranslationMode(state.mode))state.direction=state.mode;
else if(!isTranslationMode(state.direction))state.direction='en-ru';
if(!topicsById.has(state.gapTopic))state.gapTopic=mixedTopics;
let syncTimer,syncQueue=Promise.resolve();
const writeState=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}if(account){try{localStorage.setItem(key+':pending','1')}catch{}clearTimeout(syncTimer);syncTimer=setTimeout(()=>{const snapshot=JSON.stringify({progress:state});syncQueue=syncQueue.catch(()=>{}).then(async()=>{const r=await fetch('/api/account/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:snapshot});if(!r.ok)throw Error('sync failed');if(JSON.stringify({progress:state})===snapshot)try{localStorage.removeItem(key+':pending')}catch{}}).catch(()=>note('Не удалось сохранить прогресс на сервере. Он остался в браузере.'))},500)}};
const shuffle=items=>{const arr=[...items];for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr};
function build(ids,mode=state.mode){
  if(mode==='gap')return {ids,pos:0,answers:{},responses:{}};
  const contexts={};
  for(const id of ids){
    const count=bank.get(id)?.contexts?.length;
    if(count)contexts[id]=(state.records[id]?.n||0)%count;
  }
  return {ids,pos:0,answers:{},contexts,layouts:Object.fromEntries(ids.map(id=>[id,shuffle([0,1,2,3])]))};
}
function cardsAtLevel(level){
  if(level===allLevels)return words;
  return words.filter(w=>w.level===level||w.collection===level);
}
function workoutKey(){
  if(state.mode==='gap')return (state.activeAiDeck?'ai-gap:':'gap:')+state.gapTopic;
  const mode=isTranslationMode(state.mode)&&state.answerFormat==='typed'?'typed:'+state.mode:state.mode;
  if(state.activeAiDeck)return 'ai-deck:'+mode;
  const selection=state.part===allParts?state.level:state.level+':'+state.part;
  return mode==='en-ru'?selection:mode+':'+selection;
}
function clearAiDeckSessions(){
  for(const key of Object.keys(state.sessions)){
    if(key.startsWith('ai-deck:'))delete state.sessions[key];
  }
}
function newWorkout(){
  const items=state.mode==='gap'
    ? topicsById.get(state.gapTopic)?.exercises??[...gapBank.values()]
    : cardsAtLevel(state.level).filter(w=>state.part===allParts||(state.part==='phrasal'?w.phrasal:w.part===state.part));
  const pool=shuffle(items)
    .sort((a,b)=>(state.records[a.id]?.n||0)-(state.records[b.id]?.n||0));
  if(workoutKey()==='A2'&&!state.sessions.A2&&!state.records['A2-0']){
    const first=pool.findIndex(w=>w.id==='A2-0');
    if(first>=0)pool.unshift(pool.splice(first,1)[0]);
  }
  return build(pool.slice(0,state.mode==='gap'?state.gapCount:10).map(w=>w.id));
}
function session(){
  const daily=dailySession();
  if(daily)return daily;
  if(state.review)return state.review;
  const id=workoutKey();
  if(!state.sessions[id]){
    const matches=state.aiDeckFilter?.level===state.level&&state.aiDeckFilter?.part===state.part;
    state.sessions[id]=id.startsWith('ai-deck:')?build(matches||!state.aiDeckFilter?state.aiDeckIds:[])
      :id.startsWith('ai-gap:')?build([]):newWorkout();
    writeState();
  }
  return state.sessions[id];
}
const cleared=s=>s.replace(/[\[\]]/g,'');
const contextLabel=index=>index===0?'Игровая ситуация':'Простой пример';
const contextIndex=(w,s)=>s.contexts?.[w.id]??0;
const currentContext=(w,s)=>contextIndex(w,s)==='ai'&&s.aiContexts?.[w.id]
  ? s.aiContexts[w.id] : w.contexts?.[contextIndex(w,s)]??w.contexts?.[0]??w;
function currentGap(s){
  const id=s.ids[s.pos];
  const generated=s.aiGaps?.[id];
  return generated?{...generated,id,topic:topicsById.get(generated.topicId)}:gapBank.get(id);
}
function lookupTokens(text,start=0){
  let i=start,out='',last=0;
  for(const match of text.matchAll(/[\p{L}]+(?:'[\p{L}]+)*/gu)){
    out+=escapeText(text.slice(last,match.index))+'<button type="button" class="lookup" data-gloss="'+(i++)+'" aria-pressed="false">'+escapeText(match[0])+'</button>';
    last=match.index+match[0].length;
  }
  return {html:out+escapeText(text.slice(last)),next:i};
}
function marked(s,answered){
  let i=0;
  return s.replace(/\[([^\]]+)\]|[\p{L}]+(?:'[\p{L}]+)*/gu,(token,target)=>{
    if(target)return '<mark>'+(answered?'<button type="button" class="lookup" data-gloss="target" aria-pressed="false">'+target+'</button>':target)+'</mark>';
    const index=i++;
    return '<button type="button" class="lookup" data-gloss="'+index+'" aria-pressed="false">'+token+'</button>';
  });
}
const day=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')};
const route=()=>location.hash.slice(1).split('/');
const calendarDay=(date=new Date())=>Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
const reviewIntervals=[2,4,7,14,30,60];
const dailySession=()=>location.hash==='#practice/review'?state.dailyReview:null;
const practiceMode=()=>dailySession()?.direction??state.mode;
const practiceFormat=()=>dailySession()?.format??state.answerFormat;
const endsWorkout=s=>s.pos+1===s.ids.length&&(!state.infinite||state.review||s===state.dailyReview);
const reviewDue=record=>Number.isInteger(record?.reviewDue)?record.reviewDue:0;
function wordsDue(today=calendarDay()){
  const ids=new Set([...Object.keys(state.records),...state.saved]);
  return [...ids].filter(id=>bank.has(id)&&reviewDue(state.records[id])<=today);
}
function scheduleReview(record,correct,today){
  if(correct&&reviewDue(record)>today)return;
  const stage=Number.isInteger(record.reviewStage)?record.reviewStage:0;
  record.reviewStage=correct?Math.min(stage+1,reviewIntervals.length):0;
  record.reviewDue=today+(correct?reviewIntervals[record.reviewStage-1]:1);
}
function page(){
  const [section]=route();
  if(section==='settings'&&aiLocal)return section;
  return ['stats','dictionary','grammar','thinking'].includes(section)?section:'practice';
}
const view=document.getElementById('view');
const quotaCapable=Boolean(document.querySelector('meta[name="wordframe-quota"]'));
const customAIAvailable=Boolean(document.querySelector('meta[name="wordframe-custom-ai"]'));
let customAI;
if(customAIAvailable)try{customAI=JSON.parse(sessionStorage.getItem('wordframe-custom-ai'))}catch{}
const usingCustomAI=()=>Boolean(customAI?.enabled);
const withCustomAI=body=>usingCustomAI()?{...body,custom:{format:customAI.format,endpoint:customAI.endpoint,model:customAI.model,key:customAI.key}}:body;
const aiLocal=Boolean(document.querySelector('meta[name="wordframe-local-settings"]'));
const aiGapBatchCapable=Boolean(document.querySelector('meta[name="wordframe-ai-gap-batch"]'));
const aiC1Capable=Boolean(document.querySelector('meta[name="wordframe-ai-c1"]'));
const aiCountCapable=Boolean(document.querySelector('meta[name="wordframe-ai-count"]'));
const reportsCapable=Boolean(document.querySelector('meta[name="wordframe-card-report"]'));
const thinkingAiCapable=Boolean(document.querySelector('meta[name="wordframe-thinking-ai"]'));
let aiCount=6;
const aiBatchCapable=Boolean(document.querySelector('meta[name="wordframe-ai-batch"]'));
let aiEnabled=usingCustomAI()||Boolean(document.querySelector('meta[name="wordframe-ai"]'));
let aiSettings, settingsLoading=false, settingsBusy=false, settingsMessage='';
const modelTests=new Map();
if(aiLocal){document.querySelector('.lang')?.remove();const settings=document.createElement('a');settings.className='settings-link nav-icon';settings.dataset.nav='settings';settings.href='#settings';settings.title='Настройки';settings.setAttribute('aria-label','Настройки');settings.innerHTML=icon('settings')+'<span class="nav-icon-label">Настройки</span>';document.querySelector('#main-nav').append(settings)}
let quotaWrap,quotaButton,quotaPopover;
if(account&&quotaCapable){
  const nav=document.querySelector('#main-nav'),settings=nav.querySelector('.settings-link'),exit=nav.querySelector('.account-logout');
  quotaWrap=document.createElement('div');quotaWrap.className='quota-wrap';
  quotaWrap.innerHTML='<button class="quota-button" type="button" aria-label="Лимит ИИ" aria-expanded="false"><svg class="quota-ring" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><circle class="quota-ring-track" cx="12" cy="12" r="8.5" fill="none" stroke-width="3"/><circle class="quota-ring-fill" cx="12" cy="12" r="8.5" fill="none" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0" transform="rotate(-90 12 12)"/></svg><span class="quota-mobile-label">Лимит ИИ</span></button><div class="quota-popover" role="status" hidden></div>';
  nav.insertBefore(quotaWrap,settings);if(exit)nav.append(exit);
  quotaButton=quotaWrap.querySelector('button');quotaPopover=quotaWrap.querySelector('.quota-popover');
  quotaButton.addEventListener('click',()=>{const open=quotaPopover.hidden;quotaPopover.hidden=!open;quotaButton.setAttribute('aria-expanded',String(open));if(open){void refreshQuota();updateQuotaDisplay()}});
  document.addEventListener('click',e=>{if(!quotaWrap.contains(e.target)){quotaPopover.hidden=true;quotaButton.setAttribute('aria-expanded','false')}});
  setInterval(()=>{if(!quotaPopover.hidden)updateQuotaDisplay()},30000);
}
function updateQuotaDisplay(){
  if(!quotaButton||!aiSettings)return;
  let message,percent=100;
  if(usingCustomAI()||aiSettings.keySource==='personal')message='Свой API или ключ: общий лимит не действует.';
  else if(!aiSettings.configured)message='Общий ключ пока не настроен.';
  else {const q=aiSettings.quota;if(!q)return;percent=q.limit?100*q.remaining/q.limit:0;
    if(!q.resetsAt||q.resetsAt<=Date.now()){percent=100;message='Доступно '+q.limit+' карточек.\nОсталось 100%.\nПериод начнётся при генерации.';}
    else {const mins=Math.max(1,Math.ceil((q.resetsAt-Date.now())/60000));const hours=Math.floor(mins/60),minutes=mins%60;message='Осталось '+q.remaining+' из '+q.limit+' карточек.\nОсталось '+(Math.round(percent*10)/10)+'%.\nОбновится через '+(hours?hours+' ч ':'')+minutes+' мин.'}
  }
  const clamped=Math.max(0,Math.min(100,percent));
  quotaButton.querySelector('.quota-ring-fill')?.setAttribute('stroke-dashoffset',String(100-clamped));
  quotaButton.setAttribute('aria-label','Лимит ИИ. '+message);quotaPopover.textContent=message;
}
async function refreshQuota(){
  if(!quotaCapable||!account)return;
  try{const res=await fetch('/api/settings',{cache:'no-store'});if(!res.ok)return;const data=await res.json();const prev=aiEnabled;aiSettings=data;aiEnabled=usingCustomAI()||data.configured;updateQuotaDisplay();if(prev!==aiEnabled&&page()==='thinking')render()}catch{}
}
const menuToggle=document.querySelector('.menu-toggle');
function setMenu(open){menuToggle.setAttribute('aria-expanded',String(open));menuToggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню')}
menuToggle.addEventListener('click',()=>setMenu(menuToggle.getAttribute('aria-expanded')!=='true'));
document.querySelector('#main-nav').addEventListener('click',e=>{if(e.target.closest('a,button')&&!e.target.closest('.quota-wrap'))setMenu(false)});
document.addEventListener('click',e=>{if(!e.target.closest('.navwrap'))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuToggle.getAttribute('aria-expanded')==='true'){setMenu(false);menuToggle.focus()}});
const aiExamples=new Map();
let aiPending=false;
let pendingWorkout;
let generationResult;
let aiAuto=false;
let aiAttempts=new WeakMap();
const phoneLayout=window.matchMedia('(max-width:680px)');
const glossBubble=document.createElement('div');
glossBubble.id='word-translation';
glossBubble.className='gloss-bubble';
glossBubble.setAttribute('role','tooltip');
glossBubble.setAttribute('lang','ru');
glossBubble.hidden=true;
document.body.append(glossBubble);
let hint=false,gapRuleOpen=false,q='',dictFilter='all',timer,activeGloss,filtersOpen=false;
function note(msg){const e=document.getElementById('notice');e.textContent=msg;e.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('show'),2800)}
function speak(context){if(!('speechSynthesis'in window)){note('Этот браузер не поддерживает озвучку.');return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(cleared(context.sentence));u.lang='en-US';u.rate=state.speechRate||.9;const v=speechSynthesis.getVoices().find(v=>/^en[-_]/i.test(v.lang));if(v)u.voice=v;u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))note('Английская озвучка сейчас недоступна в браузере.')};speechSynthesis.speak(u)}
const btn=(action,label,cls='quietbtn',val='')=>'<button class="'+cls+'" data-act="'+action+'" data-val="'+val+'">'+label+(action==='next'?icon('arrow'):'')+'</button>';
function iconBtn(action,id,label,symbol,active=false){return '<button class="iconbtn '+(active?'saved':'')+'" data-act="'+action+'" data-val="'+id+'" aria-label="'+label+'" title="'+label+'" '+(action==='save'?'aria-pressed="'+active+'"':'')+'>'+icon(symbol)+'</button>'}
function selectionButtons(labels,action,active,className=''){
  return [...labels].map(([value,label])=>'<button type="button" class="'+className+'" data-act="'+action+'" data-val="'+value
    +'" aria-pressed="'+(value===active)+'">'+label+'</button>').join('');
}
function dailyGoal(){
  const count=state.days[day()]||0,goal=state.dailyGoal||10;
  return '<div class="daily-goal" aria-label="Ответов сегодня: '+count+' из '+goal+'"><span>Сегодня</span><strong>'+count+' / '+goal+'</strong>'
    +bar(100*count/goal)+'</div>';
}
function practiceControls(){
  const levelsAvailable=state.activeAiDeck?new Map(levels.map(level=>[level,level])):levelLabels;
  const selectedLevel=levelsAvailable.has(state.level)?state.level:'B1';
  const options=(labels,value)=>[...labels].map(([id,label])=>'<option value="'+id+'"'
    +(id===value?' selected':'')+'>'+label+'</option>').join('');
  return '<div class="setup-fields'+(levels.includes(selectedLevel)?' level-code':'')+'"><label class="filter-select">Уровень'
    +'<select id="practice-level">'+options(levelsAvailable,selectedLevel)+'</select></label>'
    +'<label class="filter-select">Часть речи<select id="practice-part">'+options(partLabels,state.part)+'</select></label>'
    +(state.activeAiDeck&&!state.review&&aiCountCapable?'<label class="filter-select count-select">Карточек<input id="ai-count" type="number" min="1" max="20" step="1" list="ai-count-options" value="'+aiCount+'"><datalist id="ai-count-options"><option value="6"><option value="10"><option value="15"><option value="20"></datalist></label>':'')+'</div>';
}
const head=(title,extra='')=>'<div class="rowhead"><h2>'+title+'</h2>'+extra+'</div>';
const bar=n=>'<div class="meter"><b style="width:'+Math.min(100,n)+'%"></b></div>';
const escapeText=value=>String(value).replace(/[&<>]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[char]));
const themePresets=[
  ['light','Светлая','#f2f4ee','#ffffff','#c4ef78'],
  ['sepia','Сепия','#f4ede1','#fbf7ef','#d9924c'],
  ['dark','Тёмная','#131714','#1d231e','#c4ef78'],
  ['midnight','Полночь','#0d1321','#151d2e','#60b6ff'],
  ['ocean','Океан','#0b191e','#12252c','#5ce0b8'],
  ['amethyst','Аметист','#151120','#1f1a2e','#a88bff']
];
const darkThemeIds=new Set(['dark','midnight','ocean','amethyst']);
function applyTheme(id){
  const t=themePresets.some(p=>p[0]===id)?id:'light';
  document.documentElement.dataset.theme=t;
  document.documentElement.dataset.themeMode=darkThemeIds.has(t)?'dark':'light';
  try{localStorage.setItem('wordframe-theme',t)}catch{}
}
const accentPresets=[['#c4ef78','Лайм'],['#60b6ff','Небо'],['#9b8cff','Индиго'],['#ff8a6b','Коралл'],['#f6c453','Янтарь'],['#5ce0b8','Мята']];
const defaultAccent='#c4ef78';
function currentAccent(){
  try{const a=localStorage.getItem('wordframe-accent');if(a&&/^#[0-9a-f]{6}$/i.test(a))return a.toLowerCase();}catch{}
  return defaultAccent;
}
function applyAccent(hex){
  if(!/^#[0-9a-f]{6}$/i.test(hex))return;
  const norm=hex.toLowerCase();
  const r=parseInt(norm.slice(1,3),16),g=parseInt(norm.slice(3,5),16),b=parseInt(norm.slice(5,7),16);
  const ink=0.2126*r+0.7152*g+0.0722*b>140?'#1c2318':'#ffffff';
  document.documentElement.style.setProperty('--accent',norm);
  document.documentElement.style.setProperty('--accent-ink',ink);
  try{if(norm===defaultAccent)localStorage.removeItem('wordframe-accent');else localStorage.setItem('wordframe-accent',norm);}catch{}
}
function themeSettings(){
  const acc=currentAccent();
  const curTheme=document.documentElement.dataset.theme||'light';
  const themesHtml=themePresets.map(([id,label,bg,card,accent])=>'<button type="button" class="theme-card" data-act="theme" data-val="'+id+'" aria-pressed="'+(curTheme===id)+'"><span class="theme-preview"><i style="background:'+bg+'"></i><i style="background:'+card+'"></i><i style="background:'+accent+'"></i></span><span>'+label+'</span></button>').join('');
  const swatches=accentPresets.map(([hex,label])=>'<button type="button" class="accent-swatch" data-act="accent" data-val="'+hex+'" style="--swatch:'+hex+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+(acc===hex)+'"></button>').join('');
  return '<section class="panel theme-panel"><div class="theme-heading"><span class="theme-icon">'+icon('moon')+'</span><div><h3>Оформление</h3><p>Тема и акцент сохраняются на этом устройстве</p></div></div>'
    +'<div class="theme-grid" role="group" aria-label="Тема оформления">'+themesHtml+'</div>'
    +'<div class="accent-settings"><span class="accent-label">Акцентный цвет</span><div class="accent-controls"><div class="accent-swatches" role="group" aria-label="Акцентный цвет">'+swatches
    +'<label class="accent-custom" title="Свой цвет" aria-label="Выбрать свой цвет"><input id="accent-picker" type="color" value="'+acc+'"></label></div>'
    +(acc!==defaultAccent?'<button type="button" class="quietbtn accent-reset" data-act="accent" data-val="'+defaultAccent+'">Сбросить</button>':'')
    +'</div></div></section>';
}
function customAISettings(){
  if(!customAIAvailable)return '';
  const settings=customAI??{};
  const value=key=>escapeText(settings[key]??'').replace(/"/g,'&quot;');
  return '<details class="panel sidebox ai-settings custom-ai"'+(settings.enabled?' open':'')+'><summary>'+icon('settings')+' Свой API</summary>'
    +'<form id="custom-ai-form"><label>Формат<select class="answer-input" name="format"><option value="openai">OpenAI</option><option value="anthropic"'+(settings.format==='anthropic'?' selected':'')+'>Anthropic</option></select></label>'
    +'<label>Адрес API<input class="answer-input" name="endpoint" type="url" maxlength="400" placeholder="https://api.example.com/v1" required value="'+value('endpoint')+'"></label>'
    +'<label>Модель<input class="answer-input" name="model" maxlength="160" required placeholder="ID модели" value="'+value('model')+'"></label>'
    +'<label>Ключ API<input class="answer-input" name="key" type="password" maxlength="512" autocomplete="off" placeholder="'+(settings.key?'Ключ сохранён в этой вкладке':'Если требуется')+'"></label>'
    +'<div class="settings-actions"><button type="submit" class="primary">Подключить</button>'
    +(settings.enabled?'<button type="button" class="quietbtn" data-act="custom-ai-off">Вернуться к PlusVibe</button>':'')+'</div>'
    +'<p class="desc">Публичный HTTPS. Подключение сохраняется до закрытия вкладки.</p></form></details>';
}
const modelSpeedBadge=speed=>speed==='fast'?'<span class="model-speed-badge speed-fast">Быстрая</span>':speed==='balanced'?'<span class="model-speed-badge speed-balanced">Баланс</span>':'';
function settingsPage(){
  if(!aiSettings)return head('Настройки')+themeSettings()+customAISettings()+'<div class="panel sidebox">'+escapeText(settingsMessage||'Загрузка…')
    +(settingsMessage?' '+btn('settings-retry','Повторить'):'')+'</div>';
  const status=quotaCapable?(aiSettings.keySource==='personal'?'Используется твой ключ.':'Используется общий ключ.'):(aiSettings.configured?'Ключ сохранён для текущего запуска.':'Ключ пока не добавлен.');
  const modelOptions=aiSettings.models.map(model=>'<label class="model-option"><input type="radio" name="model" value="'+escapeText(model.id)+'"'
    +(model.id===aiSettings.model?' checked':'')+'><span class="model-option-label">'+escapeText(model.label)+'</span>'+modelSpeedBadge(model.speed)+'</label>').join('');
  const results=[...modelTests.values()].map(result=>'<li><div class="settings-result-head"><b>'+escapeText(result.label)+'</b>'+modelSpeedBadge(result.speed)+'</div><span>'
    +escapeText(result.status)+'</span>'+(result.sample?'<span lang="en">'+escapeText(result.sample)+'</span>':'')+'</li>').join('');
  return head('Настройки')+themeSettings()+customAISettings()+'<section class="panel sidebox ai-settings"><h3 class="settings-title">Генерация через PlusVibe</h3>'
    +'<p>'+status+(quotaCapable?' Свой ключ хранится в зашифрованном виде на сервере.':' Ключ хранится в памяти сервера до перезапуска.')+'</p>'
    +'<form id="ai-settings-form"><fieldset'+(settingsBusy?' disabled':'')+'>'
    +(quotaCapable?'<div class="key-options" role="group" aria-label="Ключ для ИИ"><label><input type="radio" name="keySource" value="shared"'+(aiSettings.keySource!=='personal'?' checked':'')+'> Общий ключ · до 500 карточек за 5 часов</label><label><input type="radio" name="keySource" value="personal"'+(aiSettings.keySource==='personal'?' checked':'')+'> Свой ключ · без общего лимита</label></div>':'')
    +'<label>Свой ключ PlusVibe<input name="apiKey" class="answer-input" type="password" maxlength="246" placeholder="sk-pv-…"'
    +' autocomplete="off" autocapitalize="off" spellcheck="false"></label>'
    +'<div class="model-field"><span class="model-field-label">Модель</span><div class="model-picker" role="radiogroup" aria-label="Модель PlusVibe">'+modelOptions+'</div></div>'
    +'<div class="settings-actions"><button class="primary" type="submit">Сохранить</button>'
    +'<button class="quietbtn" type="submit" name="test" value="both">Сохранить и проверить</button></div>'
    +'<p class="desc">Проверка отправляет по одному запросу к каждой модели. При использовании общего ключа попытка расходует лимит.</p>'
    +'</fieldset></form><p role="status">'+escapeText(settingsMessage)+'</p>'
    +(results?'<ul class="settings-results" aria-live="polite">'+results+'</ul>':'')+'</section>';
}
async function settingsRequest(path,body){
  const res=await fetch(path,body===undefined?undefined:{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  const data=await res.json();
  if(!res.ok)throw Error(data.error??'Запрос не удался.');
  return data;
}
function refreshSettings(){
  if(page()==='settings')render();
}
async function loadSettings(){
  if(settingsLoading)return;
  settingsLoading=true;
  settingsMessage='';
  const prevAi=aiEnabled;
  try{
    aiSettings=await settingsRequest('/api/settings');
    aiEnabled=usingCustomAI()||aiSettings.configured;
    updateQuotaDisplay();
  }catch{
    settingsMessage='Не удалось загрузить настройки.';
  }finally{
    settingsLoading=false;
    if(page()==='settings'||(prevAi!==aiEnabled&&page()==='thinking'))render();
  }
}
async function saveAiSettings(form,testBoth){
  if(settingsBusy)return;
  const fields=new FormData(form);
  const key=fields.get('apiKey').trim();
  settingsBusy=true;
  settingsMessage='';
  form.querySelector('fieldset').disabled=true;
  try{
    aiSettings=await settingsRequest('/api/settings',{model:fields.get('model'),...(quotaCapable?{keySource:fields.get('keySource')} : {}),...(key?{apiKey:key}:{})});
    form.elements.apiKey.value='';
    aiEnabled=usingCustomAI()||aiSettings.configured;
    updateQuotaDisplay();
    settingsMessage='Настройки сохранены.';
    modelTests.clear();
    if(testBoth){
      if(!aiEnabled){
        settingsMessage='Добавь ключ, чтобы проверить модели.';
        return;
      }
      for(const model of aiSettings.models){
        const result={label:model.label,speed:model.speed,status:'Проверяю…'};
        modelTests.set(model.id,result);
        refreshSettings();
        try{
          const data=await settingsRequest('/api/settings/test',{model:model.id});
          result.status='Получено упражнение.';
          result.sample=data.sentence.replace('___',()=>data.answers[0]);
        }catch(error){
          result.status=error.message;
        }
      }
    }
  }catch(error){
    settingsMessage=error.message;
    if(form.isConnected){
      form.querySelector('fieldset').disabled=false;
      view.querySelector('.ai-settings [role="status"]').textContent=settingsMessage;
      return;
    }
  }finally{
    settingsBusy=false;
    if(!form.isConnected||form.querySelector('fieldset').disabled)refreshSettings();
  }
}
const aiButton=(kind,label,iconOnly=false,cls='')=>aiEnabled?'<button type="button" class="'+(cls||(iconOnly?'iconbtn':'quietbtn'))+'" data-act="ai" data-val="'+kind+'"'
  +(iconOnly?' data-icon-only="1" aria-label="'+escapeText(label)+'" title="'+escapeText(label)+'"':'')
  +(aiPending?' disabled aria-busy="true"':'')+' data-label="'+escapeText(label)+'">'+(iconOnly?icon('refresh'):'<span>'+(aiPending?'Генерация…':escapeText(label))+'</span>')+'</button>':'';
function topicOptions(active){
  return [...topicsByGroup].map(([group,topics])=>'<optgroup label="'+group+'">'+topics.map(topic=>
    '<option value="'+topic.id+'"'+(topic.id===active?' selected':'')+'>'+topic.title+'</option>'
  ).join('')+'</optgroup>').join('');
}
function grammar(){
  const active=topicsById.get(route()[1])??grammarTopics[0];
  const visual=grammarVisuals[active.id];
  const index=[...topicsByGroup].map(([group,topics])=>'<div class="grammar-group"><h3>'+group+'</h3>'+topics.map(topic=>
    '<a class="grammar-topic" href="#grammar/'+topic.id+'"'+(active===topic?' aria-current="true"':'')+'>'+topic.title+'</a>'
  ).join('')+'</div>').join('');
  const examples=[...active.examples,...(aiExamples.get(active.id)??[])].map(([english,russian,exampleGlosses],index)=>{
    const target=visual?.example[index];
    const start=target?english.toLowerCase().indexOf(target.toLowerCase()):-1;
    const aiIndex=index-active.examples.length;
    const text=Array.isArray(exampleGlosses)?lookupTokens(english).html
      :start<0?escapeText(english):escapeText(english.slice(0,start))
      +'<mark>'+escapeText(english.slice(start,start+target.length))+'</mark>'+escapeText(english.slice(start+target.length));
    return '<li'+(Array.isArray(exampleGlosses)?' data-ai-example="'+aiIndex+'"':'')+'><span lang="en">'+text+'</span><span class="grammar-example-translation">'+escapeText(russian)+'</span></li>';
  }).join('');
  const formula=visual?'<section class="grammar-visual-formula" aria-label="Схема построения"><h4>Как построить</h4>'
    +'<div class="grammar-formula">'+visual.formula.map(part=>'<span>'+escapeText(part)+'</span>').join('')+'</div></section>':'';
  const timeline=visual?.timeline;
  const line=timeline?'<section class="grammar-visual-timeline"><h4>На линии времени</h4><p>'+escapeText(timeline.description)
    +'</p><div class="grammar-timeline" aria-hidden="true"><div class="grammar-timeline-track"></div>'
    +timeline.bars.map(([start,end])=>'<span class="grammar-timeline-range" style="left:'+start+'%;width:'+(end-start)+'%"></span>').join('')
    +timeline.dots.map(point=>'<span class="grammar-timeline-point" style="left:'+point+'%"></span>').join('')
    +'<span class="grammar-timeline-now" style="left:'+timeline.reference+'%"></span></div>'
    +'<div class="grammar-timeline-labels" aria-hidden="true"><span>Прошлое</span><span>Сейчас</span><span>Будущее</span></div></section>':'';
  const relation=visual?.relationship?'<section class="grammar-visual-relation"><h4>Как связаны части</h4><p>'
    +escapeText(visual.description)+'</p><div class="grammar-relation">'+visual.relationship.map(part=>'<span>'+escapeText(part)+'</span>')
      .join('<span aria-hidden="true" class="grammar-relation-arrow">→</span>')+'</div></section>':'';
  return head('Грамматика')+'<div id="generation-status" role="status"></div><div class="grammar-layout"><aside class="panel grammar-index" aria-label="Темы грамматики">'+index
    +'</aside><div class="grammar-area"><label class="grammar-topic-select">Тема<select id="grammar-page-topic">'+topicOptions(active.id)
    +'</select></label><article class="panel grammar-content"><div class="grammar-visual-heading"><span class="grammar-visual-level">'+active.level
    +'</span><h3>'+active.title+'</h3></div><p class="grammar-rule">'+escapeText(active.rule)+'</p>'
    +line+relation+formula+'<section class="grammar-visual-examples"><h4>Примеры</h4><ul class="grammar-examples">'+examples+'</ul></section>'
    +'<div class="grammar-actions">'+btn('practice-topic','Упражнения по теме','primary grammar-practice',active.id)
    +aiButton('examples','Ещё примеры')+'</div></article></div></div>';
}
function contextControls(w,s){
  if(w.reverseOptions)return '';
  if(!w.contexts&&!s.aiContexts?.[w.id])return '';
  const contexts=w.contexts?w.contexts.map((_,index)=>[index,contextLabel(index)]):[[0,'Исходный пример']];
  if(s.aiContexts?.[w.id])contexts.push(['ai','Пример от ИИ']);
  const buttons=w.contexts||s.aiContexts?.[w.id]?contexts.map(([index,label])=>{
    const active=contextIndex(w,s)===index;
    return '<button class="quietbtn" data-act="context" data-val="'+index+'" aria-pressed="'+active+'">'+label+'</button>';
  }).join(''):'';
  return '<div class="contexts" role="group" aria-label="Контекст фразы">'+buttons+'</div>';
}
function cardReport(s,w,gap=false){
  if(gap)return s.aiGaps?.[w.id]?{kind:'gap',sentence:w.sentence,answer:w.answers.join(' / '),translation:w.translation}:null;
  const isContext=contextIndex(w,s)==='ai'&&s.aiContexts?.[w.id];
  if(!isContext&&!w.id.startsWith('ai-word-'))return null;
  const context=currentContext(w,s);
  return {kind:isContext?'context':'vocabulary',sentence:context.sentence,answer:w.word+' — '+w.right,translation:context.translation};
}
function reportButton(s,w,gap){
  return reportsCapable&&cardReport(s,w,gap)?iconBtn('report',w.id,'Сообщить об ошибке','flag'):'';
}
function openCardReport(){
  const s=session(),gap=practiceMode()==='gap';
  const w=gap?currentGap(s):bank.get(s.ids[s.pos]);
  const card=w&&cardReport(s,w,gap);
  if(!reportsCapable||!card||document.querySelector('.card-report'))return;
  const dialog=document.createElement('dialog');
  dialog.className='panel card-report';
  dialog.setAttribute('aria-labelledby','report-title');
  dialog.innerHTML='<form><h3 id="report-title">Сообщить об ошибке</h3>'
    +'<label>В чём проблема<select name="reason"><option value="translation">Перевод</option><option value="answer">Проверка ответа</option>'
    +'<option value="sentence">Английская фраза</option><option value="other">Другое</option></select></label>'
    +'<label>Комментарий <textarea name="comment" maxlength="400" rows="3" placeholder="Необязательно"></textarea></label>'
    +'<p class="card-report-status" role="status"></p><div class="report-actions">'
    +'<button type="button" class="quietbtn">Отмена</button><button type="submit" class="primary">Отправить</button></div></form>';
  const form=dialog.querySelector('form'),send=form.querySelector('[type="submit"]');
  form.querySelector('[type="button"]').onclick=()=>dialog.close();
  dialog.addEventListener('cancel',e=>{if(send.disabled)e.preventDefault()});
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  form.onsubmit=async e=>{
    e.preventDefault();
    if(send.disabled)return;
    const data=new FormData(form);
    const status=dialog.querySelector('.card-report-status');
    const cancel=form.querySelector('[type="button"]');
    cancel.disabled=send.disabled=true;
    status.textContent='Отправляем…';
    try{
      const response=await fetch('/api/card-report',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...card,reason:data.get('reason'),comment:data.get('comment').trim()})});
      if(!response.ok)throw Error((await response.json()).error||'Не удалось отправить сообщение.');
      dialog.close();
      note('Сообщение об ошибке отправлено.');
    }catch(error){
      status.textContent=error instanceof SyntaxError||error instanceof TypeError?'Не удалось связаться с сервером. Попробуй ещё раз.':error.message;
      cancel.disabled=send.disabled=false;
    }
  };
  document.body.append(dialog);
  dialog.showModal();
}
function entryContexts(w){
  return (w.contexts??[w]).map((context,index)=>'<div class="entry-context">'
    +(w.contexts?'<small>'+contextLabel(index)+'</small>':'')+'<p lang="en">'+cleared(context.sentence)
    +'</p><p>'+context.translation+'</p></div>').join('');
}
function choiceTranslation(w,option,index,reverse){
  if(index===0)return reverse?w.right:w.word;
  if(reverse&&w.phrasal&&w.optionTranslations)return w.options[index];
  const stored=reverse?w.reverseTranslations:w.optionTranslations;
  if(stored?.[index])return stored[index];
  const authored=w.id==='A1-4'?null:reverseChoices.authoredDistractors[w.id];
  if(authored){
    if(reverse){
      const match=authored.findIndex(value=>value.toLowerCase()===option.toLowerCase());
      if(match>=0)return w.options[match+1];
    }else{
      const match=w.options.findIndex(value=>value.toLowerCase()===option.toLowerCase());
      if(match>0)return authored[match-1];
    }
  }
  const match=words.find(card=>reverse?card.word.toLowerCase()===option.toLowerCase():card.right.toLowerCase()===option.toLowerCase());
  return match?(reverse?match.right:match.word):null;
}
function vocabularyChoices(s,w,reverse){
  const id=w.id, val=s.answers[id], answered=val!==undefined;
  // A saved answer is an index into the four choices shown in that session.
  const repaired=legacyPhrasalOptions.get(id);
  if((w.legacyOptions||repaired)&&!answered)(s.repairedPhrasal??={})[id]=true;
  const legacy=w.legacyOptions&&!s.repairedPhrasal?.[id];
  if(legacy)w={...w,options:w.legacyOptions,optionTranslations:undefined};
  else if(repaired&&s.repairedPhrasal?.[id])w={...w,...repaired};
  const options=reverse?(w.reverseOptions??reverseChoices(id,Boolean(legacy))):w.options;
  const choices=s.layouts[id].map((option,i)=>{
    const result=answered?(option===0?'ok':option===val?'bad':''):'';
    const resultIcon=result==='ok'?icon('check'):result==='bad'?icon('cross'):'';
    const translation=answered?choiceTranslation(w,options[option],option,reverse):null;
    return '<button type="button" '+(answered?'disabled ':'')+(reverse?'lang="en" ':'')+'class="choice '+result
      +'" data-act="answer" data-val="'+option+'"><span class="key">'+(i+1)+'</span><span class="choice-text">'
      +escapeText(options[option])+(answered?'<small lang="'+(reverse?'ru':'en')+'">'
        +escapeText(translation??'Перевод пока не добавлен')+'</small>':'')+'</span>'+resultIcon+'</button>';
  }).join('');
  return '<div class="choices">'+choices+'</div>';
}
function trainingCard(s,w){
  const id=w.id, val=s.answers[id], answered=val!==undefined;
  const saved=state.saved.includes(id), context=currentContext(w,s);
  const reverse=practiceMode()==='ru-en', language=reverse?'en':'ru';
  const entered=s.responses?.[id];
  const typed=answered&&val!==-1?entered!==undefined:practiceFormat()==='typed';
  const correct=escapeText(reverse?w.word:w.right);
  const hasHint=!reverse&&contextIndex(w,s)!=='ai'&&w.hint;
  const correctLabel='<span lang="'+language+'">'+correct+'</span>';
  const assessment=s.assessments?.[id];
  const status=assessment?.kind==='typo'?'Засчитано с опечаткой':assessment?.kind==='alias'?'Этот вариант подходит'
    :val===0?'Верно!':val===-1?'Карточка пропущена.':'Верный перевод — '+correctLabel+'.';
  const feedbackClass=val===0?' feedback-ok':val===-1?'':' feedback-bad';
  const feedback=answered?'<div class="feedback'+feedbackClass+'" role="status"><b>'+status+'</b>'
    +(typed&&val===-1?'<span>Верный перевод — '+correctLabel+'</span>':'')
    +(typed&&entered!==undefined?'<span>Твой ответ — <span lang="'+language+'">'+escapeText(entered)+'</span></span>':'')
    +(assessment?.kind==='typo'?'<span>Правильное написание — <span lang="'+language+'">'+escapeText(assessment.expected)+'</span></span>':'')
    +(assessment?.kind==='alias'?'<span>В карточке — '+correctLabel+'</span>':'')
    +(assessment?.kind==='other-sense'?'<small>«'+escapeText(entered)+'» подходит к другому значению «'+escapeText(w.word)+'». В этом предложении используется перевод выше.</small>':'')
    +(typed&&val===1&&entered!==undefined?'<div class="feedback-override"><button type="button" class="textbtn" data-act="accept-typed">'+icon('check')+' Засчитать мой вариант как верный</button></div>':'')
    +(reverse?'<p lang="en">'+marked(context.sentence,true)+'</p>':'<span>'+escapeText(context.translation)+'</span>')
    +(hasHint?'<small>'+w.hint+'</small>':'')+'</div>':'';
  const actions=answered?'<span class="meta">'+w.word+' · '+w.right+'</span>'+btn('next',endsWorkout(s)?'Итоги':'Дальше','primary')
    :(hasHint?btn('hint',icon('bulb')+(hint?'Скрыть подсказку':'Подсказка'),'textbtn'):'<span></span>')
      +btn('skip','Пропустить '+icon('skip'),'textbtn');
  const prompt=reverse?'<b class="reverse-meaning">'+w.right+'</b><p>'+escapeText(context.translation)+'</p>'
    :'<span class="quote" aria-hidden="true">“</span><p class="phrase" lang="en">'+marked(context.sentence,answered)+'</p>';
  const question=typed?(reverse?'Напиши перевод на английском':'Напиши перевод на русском')
    :reverse?'Выбери перевод на английский.':'Как переводится выделенное слово'+(w.word.includes(' ')?'сочетание':'')+'?';
  const answerArea=typed?(answered?'':'<form class="answer-form" id="translation-answer-form">'
    +'<input class="answer-input" name="answer" type="text" lang="'+language+'" aria-labelledby="translation-question"'
    +' autocomplete="off" autocorrect="off" autocapitalize="off" enterkeyhint="done" spellcheck="false" maxlength="160" placeholder="Твой перевод" required>'
    +'<button type="submit" class="primary">Проверить</button></form>'):vocabularyChoices(s,w,reverse);
  return '<section class="panel exercise"><div class="cardtop"><span class="counter"><strong>'+w.level+'</strong> Карточка '
    +(s.pos+1)+' / '+s.ids.length+(w.reverseOptions?' · ИИ':'')+'</span><div class="tools">'+(!reverse||answered?iconBtn('sound',id,'Прослушать фразу','volume'):'')
    +iconBtn('save',id,saved?'Убрать из словаря':'Сохранить в словарь','save',saved)+reportButton(s,w)+'</div></div>'+contextControls(w,s)
    +'<div class="prompt">'+prompt+'</div><h3 class="ask" id="translation-question">'+question+'</h3>'+answerArea+feedback
    +(hasHint&&hint&&!answered?'<p class="hint">'+w.hint+'</p>':'')
    +'<div class="actions">'+actions+'</div></section>';
}
function gapCard(s,exercise){
  const {id,topic,sentence,cue,answers,explanation,translation,glosses:gapGlosses,answerGloss}=exercise;
  const val=s.answers[id], answered=val!==undefined;
  const markClass=val===0?'gap-ok':val===1?'gap-bad':'';
  const blank=answered
    ?'<mark'+(markClass?' class="'+markClass+'"':'')+'>'+(answerGloss?'<button type="button" class="lookup" data-gloss="answer" aria-pressed="false">'+escapeText(answers[0])+'</button>':escapeText(answers[0]))+'</mark>'
    :'<span class="gap-blank" role="img" aria-label="пропуск"></span>';
  let phrase;
  if(Array.isArray(gapGlosses)){
    const parts=sentence.split('___');
    const before=lookupTokens(parts[0],0);
    const after=lookupTokens(parts[1]??'',before.next);
    phrase=before.html+blank+after.html;
  }else{
    phrase=sentence.split('___').map(escapeText).join(blank);
  }
  const entered=s.responses[id];
  const acceptedAlternative=val===0&&answers.slice(1).find(form=>normalizeAnswer(form)===normalizeAnswer(entered));
  const feedbackClass=val===0?' feedback-ok':val===1?' feedback-bad':'';
  const statusHeading=val===0?icon('check')+' Верно!'
    :val===-1?'Карточка пропущена.'
    :icon('cross')+' Неверно';
  const response=answered?'<div class="feedback'+feedbackClass+'" role="status"><b>'+statusHeading+'</b>'
    +(val===1?'<span>Твой ответ — <span class="gap-wrong" lang="en">'+escapeText(entered)+'</span> · Правильно — <span class="gap-right" lang="en">'+escapeText(answers[0])+'</span></span>'
      :val===-1?'<span>Верная форма — <span class="gap-right" lang="en">'+escapeText(answers[0])+'</span></span>':'')
    +(acceptedAlternative?'<span>Твой вариант тоже подходит: <span lang="en">'+escapeText(acceptedAlternative)+'</span></span>':'')
    +(translation?'<span>'+escapeText(translation)+'</span>':'')
    +'<small>'+escapeText(explanation)+'</small></div>'
    :'<form class="answer-form" id="gap-answer-form"><input class="answer-input" name="answer" type="text" lang="en"'
    +' aria-label="Ответ на английском" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="120" required>'
    +'<button type="submit" class="primary">Проверить</button></form>';
  const ruleBox=gapRuleOpen&&topic?'<div class="gap-rule-box" role="region" aria-label="Правило темы">'
    +'<div class="gap-rule-head"><b>'+escapeText(topic.title)+'</b>'
    +'<a class="textbtn" href="#grammar/'+topic.id+'">Открыть в грамматике</a></div>'
    +'<p>'+escapeText(topic.rule)+'</p></div>':'';
  const next=answered?btn('next',s.pos+1===s.ids.length&&(!state.infinite||state.review)?'Итоги':'Дальше','primary'):btn('skip','Пропустить '+icon('skip'),'textbtn');
  const ruleBtn=topic?'<button type="button" class="textbtn" data-act="gap-rule" aria-expanded="'+gapRuleOpen+'">'+icon('book')+(gapRuleOpen?'Скрыть правило':'Правило')+'</button>':'';
  const aiBatchBtn=state.activeAiDeck?aiButton('gap','Новая подборка · ИИ',true):'';
  const actions='<div class="gap-actions-left">'+ruleBtn+aiBatchBtn+'</div>';
  return '<section class="panel exercise"><div class="cardtop"><span class="counter"><strong>'+topic.level
    +'</strong> Карточка '+(s.pos+1)+' / '+s.ids.length+'</span><div class="tools"><span class="meta">'+topic.title+(exercise.topicId?' · ИИ':'')+'</span>'+(answered?iconBtn('sound',id,'Прослушать фразу','volume'):'')+reportButton(s,exercise,true)+'</div></div>'
    +'<div class="prompt"><p class="phrase" lang="en">'+phrase+'</p></div>'
    +'<h3 class="ask">Заполни пропуск <span class="gap-cue" lang="en">'+escapeText(cue)+'</span></h3>'
    +response+ruleBox+'<div class="actions">'+actions+next+'</div></section>';
}
function flashActions(s){
  return s.flashFlipped
    ?'<span class="meta">Оцени, насколько помнишь слово</span><div class="flash-rate-actions">'
      +btn('flash-rate',icon('cross')+' Не помню','quietbtn flash-bad','1')
      +btn('flash-rate',icon('check')+' Помню','primary flash-ok','0')+'</div>'
    :'<span class="meta">Нажми на карточку или Space</span>'+btn('flip','Показать перевод','primary');
}
function flashCard(s,w){
  const saved=state.saved.includes(w.id),flipped=Boolean(s.flashFlipped),context=currentContext(w,s);
  return '<section class="panel exercise flash-exercise"><div class="cardtop"><span class="counter"><strong>'+escapeText(w.level)+'</strong> Карточка '+(s.pos+1)+' / '+s.ids.length+'</span><div class="tools">'
    +iconBtn('sound',w.id,'Прослушать слово','volume')+iconBtn('save',w.id,saved?'Убрать из словаря':'Сохранить в словарь','save',saved)+reportButton(s,w)+'</div></div>'
    +'<button type="button" class="flash-card'+(flipped?' is-flipped':'')+'" data-act="flip" aria-pressed="'+flipped+'" aria-label="'+(flipped?'Показать слово':'Показать перевод')+'"><span class="flash-inner">'
    +'<span class="flash-face flash-front" aria-hidden="'+flipped+'"><small>Английский</small><strong lang="en">'+escapeText(w.word)+'</strong></span>'
    +'<span class="flash-face flash-back" aria-hidden="'+(!flipped)+'"><small>Перевод</small><strong lang="ru">'+escapeText(w.right)+'</strong>'
    +'<p class="flash-context" lang="en">'+escapeText(cleared(context.sentence))+'</p>'
    +'<p class="flash-context-ru">'+escapeText(context.translation)+'</p>'
    +'</span></span></button>'
    +'<div class="actions">'+flashActions(s)+'</div></section>';
}
function listeningDiff(expectedText,enteredText){
  const norm=value=>normalizeDictation(value).split(/\s+/).filter(Boolean);
  const a=norm(expectedText),b=norm(enteredText);
  if(!a.length&&!b.length)return '';
  const m=a.length,n=b.length;
  const dp=Array.from({length:m+1},()=>new Uint16Array(n+1));
  for(let i=m-1;i>=0;i--){
    for(let j=n-1;j>=0;j--){
      dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
    }
  }
  const out=[];let i=0,j=0;
  while(i<m&&j<n){
    if(a[i]===b[j]){out.push(escapeText(a[i]));i++;j++}
    else if(dp[i][j+1]>=dp[i+1][j]){out.push('<del class="diff-extra" title="Твой вариант">'+escapeText(b[j])+'</del>');j++}
    else{out.push('<ins class="diff-miss" title="Пропущено">'+escapeText(a[i])+'</ins>');i++}
  }
  while(i<m)out.push('<ins class="diff-miss" title="Пропущено">'+escapeText(a[i++])+'</ins>');
  while(j<n)out.push('<del class="diff-extra" title="Твой вариант">'+escapeText(b[j++])+'</del>');
  return out.join(' ');
}
function listeningCard(s,w){
  const context=currentContext(w,s), value=s.answers[w.id], answered=value!==undefined;
  const saved=state.saved.includes(w.id), slow=state.speechRate<0.8;
  const play=btn('sound',icon('volume')+' Прослушать фразу','quietbtn listen-play',w.id);
  const speed='<button type="button" class="quietbtn listen-speed" data-act="speech-rate" aria-pressed="'+slow+'" title="Переключить скорость озвучки">'+(slow?'0.75× Медленно':'1× Обычно')+'</button>';
  const feedback=answered?'<div class="feedback '+(value===0?'feedback-ok':value===1?'feedback-bad':'')+'" role="status">'
    +'<b>'+(value===0?'Верно!':value===-1?'Карточка пропущена.':'Есть расхождения с записью.')+'</b>'
    +(value===1&&s.responses?.[w.id]!==undefined?'<div class="listen-diff" lang="en" aria-label="Сравнение с оригиналом">'+listeningDiff(cleared(context.sentence),s.responses[w.id])+'</div>':'')
    +'<p lang="en">'+marked(context.sentence,true)+'</p><p>'+escapeText(context.translation)+'</p>'
    +(s.responses?.[w.id]!==undefined?'<small>Твой ответ — <span lang="en">'+escapeText(s.responses[w.id])+'</span></small>':'')+'</div>':'';
  return '<section class="panel exercise listen-exercise"><div class="cardtop"><span class="counter"><strong>'+escapeText(w.level)
    +'</strong> Карточка '+(s.pos+1)+' / '+s.ids.length+'</span><div class="tools">'
    +iconBtn('save',w.id,saved?'Убрать из словаря':'Сохранить в словарь','save',saved)+reportButton(s,w)+'</div></div>'
    +'<div class="prompt listen-prompt"><div class="listen-controls">'+play+speed+'</div><p class="meta">Фразу можно прослушать несколько раз.</p></div>'
    +(answered?feedback:'<h3 class="ask" id="listen-question">Напиши, что услышал</h3>'
      +'<form id="listen-answer-form" class="answer-form"><input class="answer-input" name="answer" type="text" lang="en"'
      +' aria-labelledby="listen-question" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="500" placeholder="Фраза на английском" required>'
      +'<button type="submit" class="primary">Проверить</button></form>')
    +'<div class="actions"><span></span>'
    +(answered?btn('next',endsWorkout(s)?'Итоги':'Дальше','primary'):btn('skip','Пропустить '+icon('skip'),'textbtn'))+'</div></section>';
}
function shortcutsHint(){
  if(state.mode==='gap')return 'Клавиши: Enter проверить и дальше · H правило · R озвучка';
  if(state.mode==='flash')return 'Клавиши: Space переворот · 1 не помню · 2 помню · R озвучка · S в словарь';
  if(state.mode==='listen')return 'Клавиши: Space / R озвучка · Enter проверить и дальше · S в словарь';
  if(practiceFormat()==='typed')return 'Клавиши: Enter проверить и дальше · H подсказка · R озвучка · S в словарь';
  return 'Клавиши: 1–4 выбор · Enter дальше · Space / R озвучка · H подсказка · S в словарь';
}
function training(s){
  if(s===state.dailyReview)return dailyTraining(s);
  const gap=state.mode==='gap';
  const batch=!gap&&state.activeAiDeck&&!state.review;
  const generated=state.activeAiDeck&&!state.review;
  const item=gap?currentGap(s):bank.get(s.ids[s.pos]);
  let card;
  if(item){
    card=gap?gapCard(s,item):state.mode==='flash'?flashCard(s,item):state.mode==='listen'?listeningCard(s,item):trainingCard(s,item);
  }else if(!s.ids.length){
    const themeInput=generated?'<form id="ai-theme-empty-form" class="ai-theme-empty-form"><div class="ai-theme-input-wrap"><input id="ai-theme-empty" type="text" maxlength="200" autocomplete="off" placeholder="Тема предложений, например: аэропорт или кафе" aria-label="Тема предложений" value="'+escapeText(state.aiTheme).replace(/"/g,'&quot;')+'"><button type="button" class="iconbtn ai-theme-clear" data-act="clear-ai-theme" aria-label="Очистить тему" title="Очистить тему"'+(state.aiTheme?'':' hidden')+'>'+icon('cross')+'</button></div>'+aiThemePresetsHtml()+'</form>':'';
    card=generated?'<section class="panel finish"><h3>Создай новую подборку</h3><p>'
      +(gap?'Выбери тему грамматики и количество, затем создай подборку. При желании задай тему предложений.':'Выбери уровень и часть речи, затем создай новые карточки. При желании задай тему предложений.')+'</p>'
      +themeInput
      +'<div class="finish-actions">'+aiButton(gap?'gap':'deck',gap?'Создать пропуски':'Создать подборку',false,'primary')+'</div></section>'
      :'<section class="panel finish"><h3>В этой подборке пока нет карточек</h3>'
      +'<div class="finish-actions">'+btn('level','Все уровни','primary',allLevels)+btn('part','Все части речи','quietbtn',allParts)+'</div></section>';
  }else{
    const good=s.ids.filter(id=>s.answers[id]===0).length;
    const repeatBtn=good<s.ids.length?btn('mistakes',icon('repeat')+' Повторить ошибки'):'';
    const nextBtn=generated?aiButton(gap?'gap':'deck',gap?'Новые пропуски':'Новая подборка',false,'primary'):btn('new','Новая подборка','primary');
    card='<section class="panel finish"><span class="tile">'+icon('check')+'</span><h3>Подборка пройдена</h3>'
      +'<p>'+(state.mode==='flash'?'Запомнил':'Верных ответов')+' — '+good+' из '+s.ids.length+'.</p>'
      +'<div class="finish-actions">'+repeatBtn+nextBtn+'</div></section>';
  }
  const title=state.review?'Повторение':generated?'Подборка от ИИ':'Тренировка';
  const headerExtra=state.review?'<div class="rowhead-actions">'+btn('exit-review','К тренировке','quietbtn review-back')+dailyGoal()+'</div>':dailyGoal();
  return head(title,headerExtra)+dailyReviewPanel()+trainingSetup(gap)+'<div class="grid"><div id="generation-status" role="status"></div>'+card+(item?'<p class="shortcuts-bar">'+shortcutsHint()+'</p>':'')+'</div>';
}
const reviewCountFormat=new Intl.NumberFormat('ru');
const reviewPlural=new Intl.PluralRules('ru');
function reviewWordCount(count){
  const ending={one:'слово',few:'слова',many:'слов',other:'слова'}[reviewPlural.select(count)];
  return reviewCountFormat.format(count)+' '+ending;
}
function dailyReviewPanel(){
  const count=wordsDue().length;
  const pending=state.dailyReview&&state.dailyReview.pos<state.dailyReview.ids.length;
  const description=pending?'Начатую подборку можно продолжить.':count?reviewWordCount(count)+' к повторению.'
    :Object.keys(state.records).some(id=>bank.has(id))?'На сегодня всё.':'Здесь появятся слова из словаря и пройденных упражнений.';
  return '<section class="panel daily-review" aria-labelledby="daily-review-title"><span class="tile">'+icon('repeat')+'</span>'
    +'<div class="daily-review-copy"><h3 id="daily-review-title" tabindex="-1">Повторить сегодня</h3><p>'+description+'</p></div>'
    +(pending||count?btn('daily-review',pending?'Продолжить':'Начать повторение','primary'):'')+'</section>';
}
function dailyTraining(s){
  const w=bank.get(s.ids[s.pos]);
  const heading='<div class="rowhead"><h2 id="daily-workout-title" tabindex="-1">Повторение на сегодня</h2>'
    +'<a class="quietbtn review-back" href="#practice">К тренировке</a></div>';
  if(w)return heading+'<div class="grid">'+trainingCard(s,w)+'</div>';
  const good=s.ids.filter(id=>s.answers[id]===0).length;
  const count=wordsDue().length;
  return heading+'<section class="panel finish"><span class="tile">'+icon('check')+'</span>'
    +'<h3>'+(count?'Подборка пройдена':'На сегодня всё')+'</h3><p>Верных ответов — '+good+' из '+s.ids.length+'.</p>'
    +(count?'<p class="meta">Осталось повторить '+reviewWordCount(count)+'.</p>'
      +btn('daily-review','Следующая подборка','primary'):'<p class="meta">Когда придёт время повторить слова, они снова появятся в тренажёре.</p>')+'</section>';
}
function trainingSetup(gap){
  const translation=isTranslationMode(state.mode);
  const exercise=translation?state.answerFormat:state.mode;
  const formats=[['choice','Варианты'],['typed','Свой ответ'],['listen','Аудирование'],['gap','Пропуски'],['flash','Карточки']];
  const formatField='<label class="filter-select setup-format">Упражнение<select id="practice-exercise">'
    +formats.map(([value,label])=>'<option value="'+value+'"'+(value===exercise?' selected':'')+'>'+label+'</option>').join('')+'</select></label>';
  const directions=[['en-ru','EN','RU','С английского на русский'],['ru-en','RU','EN','С русского на английский']];
  const directionField=translation?'<div class="setup-field"><span class="setup-label" id="direction-label">Направление</span>'
    +'<div class="direction-switch" role="group" aria-labelledby="direction-label">'
    +directions.map(([value,from,to,label])=>'<button type="button" data-act="mode" data-val="'+value+'" aria-label="'+label
      +'" title="'+label+'" aria-pressed="'+(state.mode===value)+'">'+from+icon('arrow')+to+'</button>').join('')+'</div></div>':'';
  const sourceControls=aiBatchCapable?'<div class="setup-field"><span class="setup-label" id="source-label">Источник</span><div class="source-switch" role="group" aria-labelledby="source-label">'
    +selectionButtons(new Map([['prepared','Готовые'],['generated','ИИ']]),'source',state.activeAiDeck?'generated':'prepared','quietbtn')+'</div></div>'
    :aiLocal?'<p class="ai-upgrade-note">Подборки с ИИ доступны после обновления сервера Wordframe.</p>':'';
  const controls=gap?'<div class="setup-fields"><label class="filter-select">Тема<select id="gap-topic"><option value="'+mixedTopics+'">Все темы</option>'
    +topicOptions(state.gapTopic)+'</select></label>'
    +'<label class="filter-select count-select" title="Размер следующей подборки">Карточек<input id="gap-count" type="number" min="1" max="20" step="1" value="'+state.gapCount+'" aria-label="Количество карточек в следующей подборке"></label></div>':practiceControls();
  const themeField=state.activeAiDeck&&!state.review?'<div class="ai-theme-row"><label class="filter-select ai-theme-field">Тема предложений (необязательно)'
    +'<div class="ai-theme-input-wrap"><input id="ai-theme" type="text" maxlength="200" autocomplete="off" placeholder="Например: аэропорт, кафе, собеседование" value="'+escapeText(state.aiTheme).replace(/"/g,'&quot;')+'">'
    +'<button type="button" class="iconbtn ai-theme-clear" data-act="clear-ai-theme" aria-label="Очистить тему" title="Очистить тему"'+(state.aiTheme?'':' hidden')+'>'+icon('cross')+'</button></div></label>'+aiThemePresetsHtml()+'</div>':'';
  const extras='<div class="training-options" role="group" aria-label="Настройки тренировки">'
    +'<button type="button" data-act="infinite" aria-pressed="'+Boolean(state.infinite)+'" title="'+(state.activeAiDeck?'После каждой подборки ИИ создаст новую и спишет лимит':'Автоматически начинать следующую подборку')+'">'+icon('infinity')+' Бесконечно</button>'
    +(state.activeAiDeck&&!state.review?'<button type="button" data-act="sentence-style" aria-pressed="'+(state.sentenceStyle==='complex')+'" title="Более длинные и сложные предложения для новых подборок ИИ">'+icon('pencil')+' Сложные предложения</button>':'')
    +(state.infinite&&state.activeAiDeck&&!state.review?'<span class="training-options-note">Новые подборки ИИ расходуют лимит</span>':'')+'</div>';
  const baseSummary=gap?(topicsById.get(state.gapTopic)?.title??'Все темы'):levelLabels.get(state.level)+' · '+partLabels.get(state.part);
  const summary=state.activeAiDeck&&!state.review&&activeTheme()?baseSummary+' · '+activeTheme():baseSummary;
  return '<section class="panel training-setup" aria-label="Настройки тренировки"><div class="setup-row">'+formatField+directionField
    +'<button type="button" class="setup-toggle" data-act="filters" aria-expanded="'+filtersOpen+'" aria-controls="practice-controls">'
    +icon('settings')+'<span class="setup-toggle-label">Настройки подборки</span><span class="setup-summary">'+escapeText(summary)+'</span></button></div>'
    +'<div id="practice-controls" class="setup-options"'+(filtersOpen?'':' hidden')+'>'+sourceControls+controls+themeField+extras+'</div></section>';
}
function wordStatus(id,today=calendarDay()){
  const r=state.records[id];
  if(!r||!r.n)return {key:'new',label:'Новое',cls:'badge-new'};
  if(reviewDue(r)<=today)return {key:'due',label:'К повторению',cls:'badge-due'};
  if((r.reviewStage||0)>=4)return {key:'mastered',label:'Закреплено',cls:'badge-ok'};
  const left=reviewDue(r)-today;
  return {key:'learning',label:'Через '+left+' дн.',cls:'badge-learn'};
}
function weakWordIds(){
  return Object.entries(state.records)
    .filter(([id,r])=>bank.has(id)&&r&&r.n>r.ok)
    .sort(([,a],[,b])=>(a.ok/a.n)-(b.ok/b.n)||(b.n-b.ok)-(a.n-a.ok))
    .map(([id])=>id);
}
function entries(){
  const today=calendarDay(),query=q.toLowerCase().trim();
  const items=state.saved.map(id=>bank.get(id)).filter(Boolean).filter(w=>{
    if(query&&!(w.word+' '+w.right).toLowerCase().includes(query))return false;
    const r=state.records[w.id];
    if(dictFilter==='due')return reviewDue(r)<=today;
    if(dictFilter==='weak')return Boolean(r&&r.n>r.ok);
    return true;
  });
  return items.length?items.map(w=>{
    const r=state.records[w.id],st=wordStatus(w.id,today);
    const meta='<div class="entry-head"><small>'+escapeText(w.level)+'</small><span class="word-badge '+st.cls+'">'+st.label+'</span>'
      +(r?.n?'<span class="word-acc" title="Верных ответов">'+r.ok+'/'+r.n+'</span>':'')+'</div>';
    return '<article class="panel entry"><div>'+meta+'<div><b lang="en">'+escapeText(w.word)+'</b> · '+escapeText(w.right)+'</div>'+entryContexts(w)+'</div><div class="tools">'+iconBtn('sound',w.id,'Прослушать фразу','volume')+iconBtn('save',w.id,'Убрать из словаря','save',true)+'</div></article>';
  }).join(''):'<p class="panel empty">По этому запросу слов пока нет.</p>';
}
function dictionary(){
  const weakIds=weakWordIds();
  const actions=(weakIds.length?btn('reviewWeak','Сложные слова ('+weakIds.length+')','quietbtn'):'')
    +(state.saved.length?btn('reviewSaved','Повторить слова','primary'):'');
  const filterPills=selectionButtons(new Map([['all','Все'],['due','К повторению'],['weak','С ошибками']]),'dict-filter',dictFilter,'quietbtn');
  return head('Мой словарь',actions?'<div class="rowhead-actions">'+actions+'</div>':'')
    +(state.saved.length?'<div class="dict-toolbar"><input id="search" class="search" aria-label="Поиск по словарю" placeholder="Найти слово или перевод"><div class="dict-filters" role="group" aria-label="Фильтр словаря">'+filterPills+'</div></div><div class="list" id="entries">'+entries()+'</div>'
      :'<div class="panel empty"><span class="tile">'+icon('book')+'</span><h3>Здесь будут твои слова</h3><p>Нажми на закладку в карточке, чтобы сохранить слово вместе с примером.</p>'+btn('practice','К тренировке','primary')+'</div>');
}
function dayKeyToDayNumber(key){
  const parts=String(key).split('-').map(Number);
  if(parts.length!==3||parts.some(n=>!Number.isInteger(n)))return null;
  return Math.floor(Date.UTC(parts[0],parts[1]-1,parts[2])/86400000);
}
function dayNumberToKey(dayNum){
  const d=new Date(dayNum*86400000);
  return [d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()].join('-');
}
function computeStreaks(){
  const active=new Set();
  for(const [k,v] of Object.entries(state.days)){
    if(v>0){const n=dayKeyToDayNumber(k);if(n!==null)active.add(n)}
  }
  if(!active.size)return {current:0,best:0};
  const sorted=[...active].sort((a,b)=>a-b);
  let best=1,run=1;
  for(let i=1;i<sorted.length;i++){
    run=sorted[i]===sorted[i-1]+1?run+1:1;
    if(run>best)best=run;
  }
  const today=calendarDay();
  let cursor=active.has(today)?today:active.has(today-1)?today-1:null,current=0;
  while(cursor!==null&&active.has(cursor)){current++;cursor--}
  return {current,best};
}
const heatmapDateFormat=new Intl.DateTimeFormat('ru',{day:'numeric',month:'short',timeZone:'UTC'});
function activityHeatmap(){
  const today=calendarDay(),goal=state.dailyGoal||10;
  const endDow=(new Date(today*86400000).getUTCDay()+6)%7;
  const total=11*7+endDow+1,start=today-total+1;
  let cells='';
  for(let d=start;d<=today;d++){
    const count=state.days[dayNumberToKey(d)]||0;
    const lvl=!count?0:count>=goal?4:count>=Math.ceil(goal*.6)?3:count>=Math.ceil(goal*.3)?2:1;
    const label=heatmapDateFormat.format(new Date(d*86400000))+': '+count;
    cells+='<span class="hm-cell" data-level="'+lvl+'" title="'+label+'" aria-label="'+label+'"></span>';
  }
  return '<div class="panel sidebox heatmap-panel"><div class="heatmap-head"><div><h3>Активность за 12 недель</h3><p class="desc">Ответов в день относительно цели ('+goal+').</p></div>'
    +'<div class="heatmap-legend" aria-hidden="true"><span>Меньше</span><i class="hm-cell" data-level="0"></i><i class="hm-cell" data-level="1"></i><i class="hm-cell" data-level="2"></i><i class="hm-cell" data-level="3"></i><i class="hm-cell" data-level="4"></i><span>Больше</span></div></div>'
    +'<div class="heatmap-grid" role="img" aria-label="Календарь активности за 12 недель">'+cells+'</div></div>';
}
function statistics(){
  const records=Object.values(state.records);
  const count=records.reduce((total,record)=>total+record.n,0);
  const correct=records.reduce((total,record)=>total+record.ok,0);
  const streaks=computeStreaks(),weakIds=weakWordIds();
  const summary=[['Ответов',count,''],['Точность',count?Math.round(100*correct/count)+'%':'—',''],['Серия дней',streaks.current,'Лучшая: '+streaks.best],['Дней практики',Object.keys(state.days).length,'']];
  const levelSections=levels.map(level=>[level,cardsAtLevel(level).map(card=>card.id)]);
  const extraSections=[['Сюжетная подборка: '+gameCollection,cardsAtLevel(gameCollection).map(card=>card.id)]];
  if(state.aiCards.length)extraSections.push(['Слова от ИИ',state.aiCards.map(card=>card.id)]);
  extraSections.push(['Пропуски',[...gapBank.keys()]]);
  const renderStatRow=([label,ids],isLevel)=>{
    const seen=ids.filter(id=>state.records[id]).length;
    return '<div class="levelstat'+(isLevel?'':' game-stat')+'"><b>'+label+'</b>'
      +bar(100*seen/ids.length)+'<span>'+seen+' / '+ids.length+'</span></div>';
  };
  const totals=levelSections.map(item=>renderStatRow(item,true)).join('')
    +'<h4 class="stats-subhead">Подборки и режимы</h4>'
    +extraSections.map(item=>renderStatRow(item,false)).join('');
  const goalButtons=selectionButtons(new Map([10,20,30,50].map(n=>[String(n),n+' в день'])),'daily-goal',String(state.dailyGoal||10),'quietbtn');
  const thinkingStatsBlock=(()=>{
    const enIds=thinkingPool('en2en').map(i=>i.id);
    const sitIds=thinkingPool('situation').map(i=>i.id);
    const frIds=thinkingPool('frame').map(i=>i.id);
    const knownSet=new Set([...enIds,...sitIds,...frIds]);
    const doneIds=Object.keys(state.thinkingDone||{});
    const extraAi=doneIds.filter(id=>!knownSet.has(id)).length;
    const rows=[
      ['Без перевода (EN → EN)',enIds],
      ['Ситуация → Фраза',sitIds],
      ['Фреймы и перефраз',frIds]
    ].map(([label,ids])=>{
      const done=ids.filter(id=>isThinkingDone(id)).length;
      const pct=ids.length?100*done/ids.length:0;
      return '<div class="levelstat game-stat"><b>'+label+'</b>'+bar(pct)+'<span>'+done+' / '+ids.length+'</span></div>';
    }).join('');
    const totalDone=enIds.filter(isThinkingDone).length+sitIds.filter(isThinkingDone).length+frIds.filter(isThinkingDone).length;
    const totalAll=enIds.length+sitIds.length+frIds.length;
    return '<div class="panel sidebox statslevels thinking-stats"><div class="thinking-stats-head"><div><h3>Мышление</h3>'
      +'<p class="desc">Пройдено карточек: '+totalDone+' из '+totalAll+(extraAi?' (и ещё '+extraAi+' от ИИ)':'')+'.</p></div>'
      +'<a class="quietbtn" href="#thinking">Перейти к разделу</a></div>'+rows+'</div>';
  })();
  return head('Твой прогресс',weakIds.length?btn('reviewWeak','Повторить сложные ('+weakIds.length+')','quietbtn'):'')
    +'<div class="statsgrid">'+summary.map(([label,value,sub])=>
      '<div class="panel sidebox"><span class="meta">'+label+'</span><strong>'+value+'</strong>'+(sub?'<small class="streak-sub">'+sub+'</small>':'')+'</div>'
    ).join('')+'</div>'
    +activityHeatmap()
    +'<div class="panel sidebox goal-panel"><div class="goal-row"><div><h3>Цель на день</h3><p class="desc">Сколько ответов ты хочешь делать ежедневно.</p></div>'
    +'<div class="goal-picker" role="group" aria-label="Цель на день">'+goalButtons+'</div></div></div>'
    +'<div class="panel sidebox statslevels"><h3>Практика по разделам</h3>'
    +'<p class="desc">Сколько разных карточек ты уже разобрал.</p>'+totals+'</div>'
    +thinkingStatsBlock
    +'<div class="panel sidebox backup-panel"><div class="goal-row"><div><h3>Резервная копия</h3><p class="desc">Экспорт и перенос прогресса, словаря и ИИ-карточек в JSON.</p></div>'
    +'<div class="backup-actions">'+btn('export-progress','Скачать JSON','quietbtn')
    +'<label class="quietbtn backup-import">Восстановить из JSON<input id="import-progress-file" type="file" accept=".json,application/json" hidden></label></div></div></div>';
}
const thinkingLevels=['A2','B1','B2','C1'];
const thinkingLevelLabels=new Map([[allLevels,'Все уровни'],...thinkingLevels.map(l=>[l,l])]);
const thinkingModes=new Map([
  ['en2en',{label:'Без перевода',sub:'EN → EN'}],
  ['situation',{label:'Ситуация → Фраза',sub:'Речь'}],
  ['frame',{label:'Фреймы и перефраз',sub:'Конструкции'}]
]);
const thinkingSessions=new Map();
const thinkingItemsById=new Map();
let thinkingAiTheme='',thinkingEvalPending=false,thinkingGenPending=false,thinkingGenStatus='';
function thinkingSourceData(){
  return typeof thinkingData!=='undefined'&&thinkingData?thinkingData:{en2en:[],situations:[],frames:[]};
}
function thinkingPool(mode){
  const data=thinkingSourceData();
  const list=mode==='en2en'?data.en2en:mode==='situation'?data.situations:data.frames;
  return Array.isArray(list)?list:[];
}
function isThinkingDone(id){return Boolean(state.thinkingDone&&state.thinkingDone[id])}
function markThinkingDone(id,score){
  if(!id)return;
  if(!state.thinkingDone||typeof state.thinkingDone!=='object'||Array.isArray(state.thinkingDone))state.thinkingDone={};
  const prev=state.thinkingDone[id];
  state.thinkingDone[id]=Number.isInteger(score)?Math.max(Number(prev)||0,score):(prev||1);
}
function recordThinkingActivity(s,id){
  s.counted??={};
  if(s.counted[id])return;
  s.counted[id]=true;
  state.days[day()]=(state.days[day()]||0)+1;
}
function buildThinkingSession(mode,level){
  const pool=thinkingPool(mode).filter(item=>level===allLevels||item.level===level);
  const unseen=shuffle(pool.filter(item=>!isThinkingDone(item.id)));
  const seen=shuffle(pool.filter(item=>isThinkingDone(item.id)));
  const limit=mode==='en2en'?10:8;
  const items=[...unseen,...seen].slice(0,limit);
  const layouts={};
  for(const item of items){
    thinkingItemsById.set(item.id,item);
    if(mode==='en2en')layouts[item.id]=shuffle([0,1,2,3]);
  }
  return {mode,level,items,pos:0,answers:{},responses:{},assessments:{},layouts,chunksOpen:{},sourceRuOpen:{},revealed:{},evaluations:{},evalErrors:{},counted:{}};
}
function thinkingSession(){
  const key=state.thinkingMode+':'+state.thinkingLevel;
  if(!thinkingSessions.has(key))thinkingSessions.set(key,buildThinkingSession(state.thinkingMode,state.thinkingLevel));
  return thinkingSessions.get(key);
}
const thinkingCanUseAI=()=>thinkingAiCapable&&aiEnabled;
const escapeAttr=value=>escapeText(value).replace(/"/g,'&quot;');
function thinkingSpeakBtn(text,label='Прослушать фразу'){
  return '<button type="button" class="iconbtn" data-act="speak-text" data-speak="'+escapeAttr(text)+'" aria-label="'+escapeAttr(label)+'" title="'+escapeAttr(label)+'">'+icon('volume')+'</button>';
}
function thinkingAiFeedbackHtml(ev){
  if(!ev)return '';
  const score=Math.max(1,Math.min(5,Number(ev.score)||1));
  const tone=score>=4?'score-high':score===3?'score-mid':'score-low';
  const pips=Array.from({length:5},(_,i)=>'<span class="score-pip'+(i<score?' filled':'')+'"></span>').join('');
  const chunks=Array.isArray(ev.chunks)&&ev.chunks.length
    ?'<div class="thinking-ai-section"><span class="thinking-ai-label">Полезные блоки</span><div class="thinking-ai-chunks">'
      +ev.chunks.map(c=>'<button type="button" class="thinking-chunk-pill" data-act="speak-text" data-speak="'+escapeAttr(c)+'" lang="en" title="Прослушать">'+escapeText(c)+icon('volume')+'</button>').join('')
      +'</div></div>':'';
  return '<div class="thinking-ai-feedback '+tone+'" role="status">'
    +'<div class="thinking-ai-head"><div class="thinking-score-badge"><strong>'+score+' / 5</strong><span class="score-pips" aria-hidden="true">'+pips+'</span></div>'
    +'<p class="thinking-ai-verdict">'+escapeText(ev.verdict||'')+'</p></div>'
    +(ev.corrected?'<div class="thinking-ai-section"><span class="thinking-ai-label">Исправленный вариант</span><div class="thinking-model-line"><span lang="en">'+escapeText(ev.corrected)+'</span>'+thinkingSpeakBtn(ev.corrected)+'</div></div>':'')
    +(ev.native?'<div class="thinking-ai-section"><span class="thinking-ai-label">Как скажет носитель</span><div class="thinking-model-line thinking-native-line"><span lang="en">'+escapeText(ev.native)+'</span>'+thinkingSpeakBtn(ev.native)+'</div></div>':'')
    +(ev.calque&&ev.calque.trim()?'<div class="thinking-ai-section thinking-calque-box"><span class="thinking-ai-label">Калька с русского</span><p>'+escapeText(ev.calque)+'</p></div>':'')
    +chunks+'</div>';
}
function thinkingEn2EnCard(s,card){
  const id=card.id,val=s.answers[id],answered=val!==undefined;
  const entered=s.responses[id];
  const typed=answered&&val!==-1?entered!==undefined:state.thinkingEnFormat==='typed';
  const markClass=val===0?'gap-ok':val>0?'gap-bad':'';
  const blank=answered
    ?'<mark'+(markClass?' class="'+markClass+'"':'')+'>'+escapeText(card.word)+'</mark>'
    :'<span class="gap-blank" role="img" aria-label="blank"></span>';
  const clueHtml=String(card.clue||'').split('___').map(escapeText).join(blank);
  const completedSentence=String(card.clue||'').replace('___',()=>card.word);
  const formatToggle=answered?'':'<div class="thinking-en-format" role="group" aria-label="Answer mode">'
    +'<button type="button" data-act="thinking-en-format" data-val="choice" aria-pressed="'+(state.thinkingEnFormat==='choice')+'">Choice</button>'
    +'<button type="button" data-act="thinking-en-format" data-val="typed" aria-pressed="'+(state.thinkingEnFormat==='typed')+'">Type</button></div>';
  let answerArea='';
  if(!typed){
    const layout=s.layouts[id]??[0,1,2,3];
    answerArea='<div class="choices">'+layout.map((optIdx,i)=>{
      const result=answered?(optIdx===0?'ok':optIdx===val?'bad':''):'';
      const resultIcon=result==='ok'?icon('check'):result==='bad'?icon('cross'):'';
      return '<button type="button" '+(answered?'disabled ':'')+'lang="en" class="choice '+result
        +'" data-act="thinking-en-answer" data-val="'+optIdx+'"><span class="key">'+(i+1)+'</span><span class="choice-text">'
        +escapeText(card.options[optIdx])+'</span>'+resultIcon+'</button>';
    }).join('')+'</div>';
  }else if(!answered){
    answerArea='<form class="answer-form" id="thinking-en-form">'
      +'<input class="answer-input" name="answer" type="text" lang="en" aria-label="Missing English word"'
      +' autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="100" placeholder="Type the word in English" required>'
      +'<button type="submit" class="primary">Check</button></form>';
  }
  const assessment=s.assessments[id];
  const feedbackClass=val===0?' feedback-ok':val===-1?'':' feedback-bad';
  const statusHeading=assessment?.kind==='typo'?icon('check')+' Засчитано с опечаткой'
    :val===0?icon('check')+' Верно!'
    :val===-1?'Карточка пропущена.'
    :icon('cross')+' Неверно';
  const feedback=answered?'<div class="feedback'+feedbackClass+'" role="status"><b>'+statusHeading+'</b>'
    +(typed&&val>0?'<span>Твой ответ — <span class="gap-wrong" lang="en">'+escapeText(entered)+'</span> · Правильно — <span class="gap-right" lang="en">'+escapeText(card.word)+'</span></span>'
      :val===-1||val>0?'<span>Правильный ответ — <span class="gap-right" lang="en">'+escapeText(card.word)+'</span></span>':'')
    +(assessment?.kind==='typo'?'<span>Точное написание — <span class="gap-right" lang="en">'+escapeText(card.word)+'</span></span>':'')
    +'<div class="thinking-completed-row"><span lang="en">'+escapeText(completedSentence)+'</span>'+thinkingSpeakBtn(completedSentence)+'</div>'
    +(card.noteRu?'<small>'+escapeText(card.noteRu)+'</small>':'')+'</div>':'';
  const isLast=s.pos+1>=s.items.length;
  const actions=answered
    ?'<span class="meta" lang="en">'+escapeText(card.word)+' · '+escapeText(card.part||'')+'</span>'
      +'<button type="button" class="primary" data-act="thinking-next">'+(isLast?'Итоги':'Дальше')+icon('arrow')+'</button>'
    :'<span></span><button type="button" class="textbtn" data-act="thinking-skip">Skip '+icon('skip')+'</button>';
  return '<section class="panel exercise thinking-card thinking-en-card"><div class="cardtop">'
    +'<span class="counter" lang="en"><strong>'+escapeText(card.level)+'</strong>'
    +(card.part?'<span class="thinking-tag">'+escapeText(card.part)+'</span>':'')
    +'<span>'+(s.pos+1)+' / '+s.items.length+(card.isAi?' · AI':'')+'</span></span>'
    +'<div class="tools">'+formatToggle+(answered?thinkingSpeakBtn(completedSentence):'')+'</div></div>'
    +'<div class="prompt thinking-en-prompt" lang="en">'
    +'<span class="thinking-eyebrow">Definition</span>'
    +'<p class="thinking-definition">'+escapeText(card.definition)+'</p>'
    +'<span class="thinking-eyebrow">In context</span>'
    +'<p class="phrase thinking-clue">'+clueHtml+'</p></div>'
    +'<h3 class="ask" lang="en">'+(typed?'Type the missing word':'Pick the word that fits')+'</h3>'
    +answerArea+feedback+'<div class="actions">'+actions+'</div></section>';
}
function thinkingSituationCard(s,card){
  const id=card.id,draft=s.responses[id]??'',chunksOpen=Boolean(s.chunksOpen[id]);
  const revealed=Boolean(s.revealed[id]),ev=s.evaluations[id],evErr=s.evalErrors[id];
  const aiReady=thinkingCanUseAI(),isLast=s.pos+1>=s.items.length;
  const doneBadge=isThinkingDone(id)?'<span class="word-badge badge-ok">Пройдено</span>':'';
  const chunksBlock=Array.isArray(card.chunks)&&card.chunks.length
    ?'<div class="thinking-chunks-wrap"><button type="button" class="textbtn thinking-toggle-btn" data-act="thinking-chunks" aria-expanded="'+chunksOpen+'">'
      +icon('bulb')+(chunksOpen?'Скрыть опорные блоки':'Опорные блоки ('+card.chunks.length+')')+'</button>'
      +(chunksOpen?'<div class="thinking-chunks-list" role="group" aria-label="Опорные блоки — нажми, чтобы вставить">'
        +card.chunks.map(c=>'<button type="button" class="thinking-chunk-chip" data-act="thinking-insert-chunk" data-val="'+escapeAttr(c)+'" lang="en" title="Вставить в ответ">+ '+escapeText(c)+'</button>').join('')
        +'</div>':'')+'</div>':'';
  const revealBlock=revealed?'<div class="thinking-models-box"><span class="thinking-ai-label">Варианты носителей</span>'
    +'<ul class="thinking-models-list">'+(card.models||[]).map(m=>'<li><span lang="en">'+escapeText(m)+'</span>'+thinkingSpeakBtn(m)+'</li>').join('')+'</ul>'
    +(card.thinkTip?'<p class="thinking-tip"><strong>Как думает носитель:</strong> '+escapeText(card.thinkTip)+'</p>':'')+'</div>':'';
  const primaryActions=aiReady
    ?'<button type="button" class="primary" data-act="thinking-evaluate"'+(thinkingEvalPending?' disabled aria-busy="true"':'')+'>'+icon('spark')+(thinkingEvalPending?' Разбираем…':' Разобрать с ИИ')+'</button>'
      +'<button type="button" class="quietbtn" data-act="thinking-reveal">'+(revealed?'Скрыть варианты':'Показать варианты носителей')+'</button>'
    :'<button type="button" class="primary" data-act="thinking-reveal">'+(revealed?'Скрыть варианты':'Показать варианты носителей')+'</button>';
  const navAction=(revealed||ev)
    ?'<button type="button" class="primary" data-act="thinking-next">'+(isLast?'Итоги':'Дальше')+icon('arrow')+'</button>'
    :'<button type="button" class="textbtn" data-act="thinking-skip">Пропустить '+icon('skip')+'</button>';
  return '<section class="panel exercise thinking-card"><div class="cardtop">'
    +'<span class="counter"><strong>'+escapeText(card.level)+'</strong>'
    +(card.category?'<span class="thinking-tag">'+escapeText(card.category)+'</span>':'')
    +' Карточка '+(s.pos+1)+' / '+s.items.length+(card.isAi?' · ИИ':'')+'</span>'
    +'<div class="tools">'+doneBadge+'</div></div>'
    +'<div class="prompt thinking-situation-box">'
    +'<span class="thinking-eyebrow">Ситуация</span>'
    +'<p class="thinking-situation-text">'+escapeText(card.prompt)+'</p>'
    +(card.goal?'<p class="thinking-goal"><strong>Цель:</strong> '+escapeText(card.goal)+'</p>':'')+'</div>'
    +chunksBlock
    +'<div class="thinking-compose"><div class="thinking-compose-head"><label for="thinking-answer">Твой ответ на английском</label>'
    +'<span class="thinking-char-count" id="thinking-char-count">'+draft.length+' / 500</span></div>'
    +'<textarea id="thinking-answer" class="thinking-textarea" lang="en" rows="3" maxlength="500" spellcheck="true"'
    +' placeholder="Сформулируй мысль сразу по-английски, без дословного перевода…">'+escapeText(draft)+'</textarea>'
    +'<div class="thinking-eval-actions">'+primaryActions+'</div></div>'
    +(evErr?'<div class="feedback feedback-bad" role="status"><b>Не удалось разобрать ответ</b><span>'+escapeText(evErr)+'</span></div>':'')
    +thinkingAiFeedbackHtml(ev)+revealBlock
    +'<div class="actions"><span class="meta">'+(aiReady?'Ctrl+Enter — разобрать с ИИ':'Сравни свой ответ с вариантами носителей')+'</span>'+navAction+'</div></section>';
}
function thinkingFrameCard(s,card){
  const id=card.id,draft=s.responses[id]??'',ruOpen=Boolean(s.sourceRuOpen[id]);
  const revealed=Boolean(s.revealed[id]),ev=s.evaluations[id],evErr=s.evalErrors[id];
  const aiReady=thinkingCanUseAI(),isLast=s.pos+1>=s.items.length;
  const doneBadge=isThinkingDone(id)?'<span class="word-badge badge-ok">Пройдено</span>':'';
  const revealBlock=revealed?'<div class="thinking-models-box"><span class="thinking-ai-label">Эталонные варианты</span>'
    +'<ul class="thinking-models-list">'+(card.models||[]).map(m=>'<li><span lang="en">'+escapeText(m)+'</span>'+thinkingSpeakBtn(m)+'</li>').join('')+'</ul>'
    +(card.thinkTip?'<p class="thinking-tip"><strong>Почему этот фрейм работает:</strong> '+escapeText(card.thinkTip)+'</p>':'')+'</div>':'';
  const primaryActions=aiReady
    ?'<button type="button" class="primary" data-act="thinking-evaluate"'+(thinkingEvalPending?' disabled aria-busy="true"':'')+'>'+icon('spark')+(thinkingEvalPending?' Разбираем…':' Разобрать с ИИ')+'</button>'
      +'<button type="button" class="quietbtn" data-act="thinking-reveal">'+(revealed?'Скрыть эталон':'Показать эталон')+'</button>'
    :'<button type="button" class="primary" data-act="thinking-reveal">'+(revealed?'Скрыть эталон':'Показать эталон')+'</button>';
  const navAction=(revealed||ev)
    ?'<button type="button" class="primary" data-act="thinking-next">'+(isLast?'Итоги':'Дальше')+icon('arrow')+'</button>'
    :'<button type="button" class="textbtn" data-act="thinking-skip">Пропустить '+icon('skip')+'</button>';
  return '<section class="panel exercise thinking-card"><div class="cardtop">'
    +'<span class="counter"><strong>'+escapeText(card.level)+'</strong> Карточка '+(s.pos+1)+' / '+s.items.length+(card.isAi?' · ИИ':'')+'</span>'
    +'<div class="tools">'+doneBadge+'</div></div>'
    +'<div class="thinking-frame-banner"><div class="thinking-frame-main"><span class="thinking-eyebrow">Фрейм</span>'
    +'<strong class="thinking-frame-code" lang="en">'+escapeText(card.frame)+'</strong>'
    +'<span class="thinking-frame-meaning">'+escapeText(card.frameMeaning)+'</span></div>'
    +'<div class="tools">'+thinkingSpeakBtn(card.frame,'Прослушать фрейм')
    +'<button type="button" class="quietbtn thinking-insert-frame" data-act="thinking-insert-chunk" data-val="'+escapeAttr(card.frame)+'">Вставить</button></div></div>'
    +'<div class="prompt thinking-source-box"><span class="thinking-eyebrow">Исходная фраза</span>'
    +'<p class="phrase thinking-source-phrase" lang="en">'+escapeText(card.source)+'</p>'
    +(card.sourceRu?'<div class="thinking-source-ru-wrap"><button type="button" class="textbtn" data-act="thinking-source-ru" aria-expanded="'+ruOpen+'">'
      +(ruOpen?'Скрыть смысл по-русски':'Показать смысл по-русски')+'</button>'
      +(ruOpen?'<p class="thinking-source-ru">'+escapeText(card.sourceRu)+'</p>':'')+'</div>':'')
    +(card.task?'<p class="thinking-goal"><strong>Задание:</strong> '+escapeText(card.task)+'</p>':'')+'</div>'
    +'<div class="thinking-compose"><div class="thinking-compose-head"><label for="thinking-answer">Перефраз на английском</label>'
    +'<span class="thinking-char-count" id="thinking-char-count">'+draft.length+' / 500</span></div>'
    +'<textarea id="thinking-answer" class="thinking-textarea" lang="en" rows="3" maxlength="500" spellcheck="true"'
    +' placeholder="Перефразируй фразу через «'+escapeAttr(card.frame)+'»…">'+escapeText(draft)+'</textarea>'
    +'<div class="thinking-eval-actions">'+primaryActions+'</div></div>'
    +(evErr?'<div class="feedback feedback-bad" role="status"><b>Не удалось разобрать ответ</b><span>'+escapeText(evErr)+'</span></div>':'')
    +thinkingAiFeedbackHtml(ev)+revealBlock
    +'<div class="actions"><span class="meta">'+(aiReady?'Ctrl+Enter — разобрать с ИИ':'Попробуй пересобрать мысль через фрейм')+'</span>'+navAction+'</div></section>';
}
function thinkingPage(){
  const mode=state.thinkingMode,level=state.thinkingLevel,s=thinkingSession();
  const modeTabs=[...thinkingModes].map(([id,{label,sub}])=>'<button type="button" class="quietbtn thinking-mode-tab" data-act="thinking-mode" data-val="'+id
    +'" aria-pressed="'+(id===mode)+'"><span>'+label+'</span><small>'+sub+'</small></button>').join('');
  const levelOpts=[...thinkingLevelLabels].map(([id,label])=>'<option value="'+id+'"'+(id===level?' selected':'')+'>'+label+'</option>').join('');
  const modePool=thinkingPool(mode).filter(item=>level===allLevels||item.level===level);
  const doneInPool=modePool.filter(item=>isThinkingDone(item.id)).length;
  const aiReady=thinkingCanUseAI();
  const aiGenBar=aiReady?'<form id="thinking-ai-gen-form" class="thinking-ai-bar">'
    +'<div class="thinking-ai-bar-input"><input id="thinking-ai-theme" type="text" maxlength="200" autocomplete="off" placeholder="Тема для ИИ (необязательно): работа, поездки, переговоры…" value="'+escapeAttr(thinkingAiTheme)+'"></div>'
    +'<button type="submit" class="quietbtn thinking-ai-gen-btn"'+(thinkingGenPending?' disabled aria-busy="true"':'')+'>'+icon('spark')+(thinkingGenPending?' Генерируем…':' Сгенерировать ещё с ИИ (+3)')+'</button>'
    +'</form>'
    :(thinkingAiCapable&&aiLocal?'<p class="thinking-ai-hint">ИИ-разбор ответов и генерация заданий появятся после добавления ключа в <a href="#settings">Настройках</a>.</p>':'');
  const setup='<section class="panel training-setup thinking-setup" aria-label="Режимы мышления">'
    +'<div class="thinking-setup-top"><div class="source-switch thinking-mode-switch" role="group" aria-label="Режим мышления">'+modeTabs+'</div>'
    +'<div class="thinking-setup-controls"><label class="filter-select thinking-level-field">Уровень<select id="thinking-level">'+levelOpts+'</select></label>'
    +'<button type="button" class="quietbtn thinking-new-btn" data-act="thinking-new" title="Собрать новую подборку">'+icon('refresh')+' Новая подборка</button></div></div>'
    +'<div class="thinking-progress-row"><span class="meta">Пройдено в режиме: <strong>'+doneInPool+' / '+modePool.length+'</strong></span>'
    +(s.items.length?'<span class="meta">Подборка: '+Math.min(s.pos+1,s.items.length)+' / '+s.items.length+'</span>':'')+'</div>'
    +aiGenBar
    +(thinkingGenStatus?'<p class="thinking-gen-status" role="status">'+escapeText(thinkingGenStatus)+'</p>':'')+'</section>';
  const card=s.items[s.pos];
  let body='';
  if(card){
    body=mode==='en2en'?thinkingEn2EnCard(s,card):mode==='situation'?thinkingSituationCard(s,card):thinkingFrameCard(s,card);
  }else if(!s.items.length){
    body='<section class="panel finish"><h3>Для этого фильтра пока нет карточек</h3><p class="meta">Попробуй выбрать «Все уровни» или сгенерировать задания с ИИ.</p>'
      +'<div class="finish-actions"><button type="button" class="primary" data-act="thinking-level-all">Все уровни</button></div></section>';
  }else{
    const completed=s.items.filter(item=>mode==='en2en'?s.answers[item.id]===0:(s.revealed[item.id]||s.evaluations[item.id])).length;
    body='<section class="panel finish"><span class="tile">'+icon('check')+'</span><h3>Подборка пройдена</h3>'
      +'<p>'+(mode==='en2en'?'Верных ответов':'Разобрано заданий')+' — '+completed+' из '+s.items.length+'.</p>'
      +'<div class="finish-actions"><button type="button" class="primary" data-act="thinking-new">Новая подборка</button>'
      +(aiReady?'<button type="button" class="quietbtn" data-act="thinking-generate-more"'+(thinkingGenPending?' disabled':'')+'>'+icon('spark')+' Сгенерировать ещё с ИИ</button>':'')
      +'</div></section>';
  }
  const shortcutHint=card&&mode==='en2en'?'<p class="shortcuts-bar" lang="en">'+(state.thinkingEnFormat==='typed'?'Keys: Enter check / next · R listen':'Keys: 1–4 pick · Enter next · R listen')+'</p>':'';
  return head('Мышление',dailyGoal())+setup+'<div class="grid">'+body+shortcutHint+'</div>';
}
async function thinkingEvaluate(){
  if(!thinkingCanUseAI()||thinkingEvalPending)return;
  const s=thinkingSession(),card=s.items[s.pos];
  if(!card||!['situation','frame'].includes(s.mode))return;
  const textarea=view.querySelector('#thinking-answer');
  const answer=(textarea?textarea.value:(s.responses[card.id]??'')).trim();
  s.responses[card.id]=textarea?textarea.value:(s.responses[card.id]??'');
  if(!answer){
    note('Напиши свой ответ на английском перед разбором.');
    textarea?.focus();
    return;
  }
  if(answer.length>500){note('Ответ не должен превышать 500 символов.');return}
  if(/[<>&]/.test(answer)){note('Убери символы <, > и & из ответа.');return}
  thinkingEvalPending=true;
  delete s.evalErrors[card.id];
  render();
  const payload=s.mode==='situation'
    ?{mode:'situation',level:card.level,prompt:card.prompt,goal:card.goal,chunks:card.chunks,models:card.models,answer}
    :{mode:'frame',level:card.level,prompt:card.task||card.source,source:card.source,frame:card.frame,models:card.models,answer};
  try{
    const res=await fetch('/api/thinking/evaluate',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(withCustomAI(payload))
    });
    const data=await res.json();
    if(!res.ok)throw Error(data.error||'Не удалось получить разбор от ИИ.');
    s.evaluations[card.id]=data;
    markThinkingDone(card.id,data.score);
    recordThinkingActivity(s,card.id);
    writeState();
  }catch(err){
    s.evalErrors[card.id]=err instanceof SyntaxError||err instanceof TypeError?'Не удалось связаться с сервером. Попробуй ещё раз.':err.message;
  }finally{
    thinkingEvalPending=false;
    void refreshQuota();
    if(page()==='thinking')render();
  }
}
async function thinkingGenerate(){
  if(!thinkingCanUseAI()||thinkingGenPending)return;
  const s=thinkingSession(),mode=s.mode;
  const level=thinkingLevels.includes(state.thinkingLevel)?state.thinkingLevel:'B1';
  const theme=thinkingAiTheme.trim().slice(0,200);
  if(theme&&/[<>&]/.test(theme)){note('Тема не должна содержать символы <, > и &.');return}
  const history=s.items.map(item=>String(mode==='frame'?item.source:(item.word||item.prompt||'')).slice(0,260)).filter(Boolean).slice(-20);
  thinkingGenPending=true;
  thinkingGenStatus='Генерируем 3 новых задания…';
  render();
  try{
    const res=await fetch('/api/thinking/generate',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(withCustomAI({mode,level,...(theme?{theme}:{}),count:3,history}))
    });
    const data=await res.json();
    if(!res.ok)throw Error(data.error||'Не удалось сгенерировать задания.');
    if(!Array.isArray(data.items)||!data.items.length)throw Error('Сервер вернул пустой список заданий.');
    const added=data.items.map(item=>{
      const rawId=typeof item.id==='string'&&item.id&&!thinkingItemsById.has(item.id)?item.id:'ai-th-'+crypto.randomUUID();
      const card={...item,id:rawId,level:item.level||level,isAi:true};
      thinkingItemsById.set(card.id,card);
      if(mode==='en2en')s.layouts[card.id]=shuffle([0,1,2,3]);
      return card;
    });
    const wasFinished=s.pos>=s.items.length;
    const startIdx=s.items.length;
    s.items.push(...added);
    if(wasFinished)s.pos=startIdx;
    const quotaNote=Number.isInteger(data.quotaCharged)&&data.quotaCharged>0?' Списано из лимита: '+data.quotaCharged+'.':'';
    thinkingGenStatus='Добавлено '+added.length+' заданий от ИИ.'+quotaNote;
    note('Добавлено '+added.length+' заданий от ИИ.');
  }catch(err){
    thinkingGenStatus=err instanceof SyntaxError||err instanceof TypeError?'Не удалось связаться с сервером. Попробуй ещё раз.':err.message;
  }finally{
    thinkingGenPending=false;
    void refreshQuota();
    if(page()==='thinking')render();
  }
}
function thinkingAnswerEn(val,response,assessment){
  const s=thinkingSession(),card=s.items[s.pos];
  if(!card||s.mode!=='en2en'||s.answers[card.id]!==undefined)return;
  s.answers[card.id]=val;
  if(response!==undefined)s.responses[card.id]=response;
  if(assessment)s.assessments[card.id]=assessment;
  if(val===0){
    markThinkingDone(card.id,5);
    recordThinkingActivity(s,card.id);
  }else if(val!==-1){
    recordThinkingActivity(s,card.id);
  }
  writeState();
  render();
  if(phoneLayout.matches)view.querySelector('[data-act="thinking-next"]')?.scrollIntoView({block:'nearest'});
}
let lastTraining;
function render(){
  closeGloss();
  const p=page();
  document.body.dataset.page=p;
  document.querySelectorAll('[data-nav]').forEach(a=>{
    a.classList.toggle('active',a.dataset.nav===p);
    if(a.dataset.nav===p)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  if(p==='practice'){
    const s=session(), answered=s.answers[s.ids[s.pos]]!==undefined;
    const newCard=lastTraining?.session!==s||lastTraining.pos!==s.pos;
    view.innerHTML=training(s);
    updateGenerationStatus();
    const input=view.querySelector('#translation-answer-form input, #listen-answer-form input');
    if(input&&s.draft)input.value=s.draft;
    if(newCard)view.querySelector('.exercise, .finish')?.classList.add('enter');
    if(!newCard&&answered&&!lastTraining.answered)view.querySelector('.feedback')?.classList.add('enter');
    lastTraining={session:s,pos:s.pos,answered};
    maybeGenerate();
    return;
  }
  filtersOpen=false;
  lastTraining=undefined;
  if(p==='settings'){
    view.innerHTML=settingsPage();
    if(!aiSettings&&!settingsLoading&&!settingsMessage)void loadSettings();
    return;
  }
  view.innerHTML=p==='grammar'?grammar():p==='thinking'?thinkingPage():p==='stats'?statistics():dictionary();
  updateGenerationStatus();
  const search=document.getElementById('search');
  if(search)search.value=q;
}
function answer(n,response,assessment){
  const s=session(),id=s.ids[s.pos];
  if(!id||s.answers[id]!==undefined)return;
  s.answers[id]=n;
  delete s.draft;
  if(response!==undefined)(s.responses??={})[id]=response;
  if(assessment)(s.assessments??={})[id]=assessment;
  if(n!==-1){
    const r=state.records[id]||(state.records[id]={n:0,ok:0});
    r.n++;
    if(n===0)r.ok++;
    if(isTranslationMode(practiceMode())||practiceMode()==='listen'||practiceMode()==='flash')scheduleReview(r,n===0,calendarDay());
    state.days[day()]=(state.days[day()]||0)+1;
  }
  hint=false;
  filtersOpen=false;
  writeState();
  render();
  if(phoneLayout.matches)view.querySelector('[data-act="next"]')?.scrollIntoView({block:'nearest'});
}
function maybeGenerate(){
  if(!aiAuto||!aiEnabled||aiPending||page()!=='practice'||state.review||dailySession())return;
  if(aiBatchCapable&&state.mode!=='gap')return;
  const s=session(), id=s.ids[s.pos];
  if(!id||s.answers[id]!==undefined||s.aiContexts?.[id]||s.aiGaps?.[id])return;
  const attempts=aiAttempts.get(s)??new Set();
  if(attempts.has(id))return;
  if(state.mode==='gap'&&Object.keys(s.aiGaps??{}).length>=10)return;
  attempts.add(id);
  aiAttempts.set(s,attempts);
  void generate(state.mode==='gap'?'gap':'context',true);
}
function stopAutoGeneration(){
  aiAuto=false;
  view.querySelector('[data-act="ai-auto"]')?.setAttribute('aria-pressed','false');
}
function updateGenerationStatus(){
  const status=view.querySelector('#generation-status');
  if(!status)return;
  if(!pendingWorkout?.matches()){
    const result=generationResult;
    if(!result?.matches()){status.replaceChildren();return}
    status.innerHTML='<div class="panel generation-result '+(result.error?'generation-error':'')+'">'
      +'<div><strong>'+escapeText(result.title)+'</strong>'
      +(result.message?'<p>'+escapeText(result.message)+'</p>':'')
      +(result.quota?'<p class="meta">'+escapeText(result.quota)+'</p>':'')+'</div><div class="generation-actions">'
      +(result.accept?btn('generation-accept','Начать с '+result.count,'primary'):'')
      +btn('generation-dismiss','Закрыть','quietbtn')+'</div></div>';
    return;
  }
  if(status.firstElementChild)return;
  const title=pendingWorkout.kind==='gap'?'Готовим упражнения':'Собираем карточки';
  status.innerHTML='<div class="panel generation-panel"><div class="generation-copy">'
    +'<strong>'+title+'</strong><p>Модель составляет задания. Это может занять до двух минут.</p>'
    +'<div class="generation-track" aria-hidden="true"><span></span></div></div></div>';
}
function generationQuota(data,sharedExpected){
  if(data?.quotaCharged===null)return 'Общий лимит здесь не используется.';
  if(data?.quotaCharged===0)return 'Общий лимит не списан.';
  if(Number.isInteger(data?.quotaCharged)&&data.quotaCharged>0)return 'Списано из общего лимита: '+data.quotaCharged+'.';
  return sharedExpected?'Списание общего лимита не удалось подтвердить.':'';
}
function generationFailure(error,data,matches,sharedExpected){
  if(!matches())return;
  generationResult={title:'Генерация не удалась',error:true,message:error,quota:generationQuota(data,sharedExpected),matches};
}
function offerGeneratedBatch(cards,count,data,matches,sharedExpected,apply){
  const partial=cards.length<count;
  const show=()=>{
    apply();
    generationResult={title:'Готово '+cards.length+' из '+count,quota:generationQuota(data,sharedExpected),matches};
  };
  if(!partial){show();return true}
  generationResult={
    title:'Готово '+cards.length+' из '+count,message:'Остальные задания не прошли проверку.',
    quota:generationQuota(data,sharedExpected),matches,count:cards.length,accept:show
  };
  return false;
}
async function generateGapBatch(){
  const count=state.gapCount,s=session(),originalPage=location.hash,originalTopic=state.gapTopic;
  if(!aiGapBatchCapable){note('Для создания подборки пропусков требуется обновить сервер.');return}
  if(!Number.isInteger(count)||count<1||count>20){note('Укажи количество карточек от 1 до 20.');return}
  const sharedExpected=Boolean(quotaButton&&!usingCustomAI()&&aiSettings?.keySource!=='personal');
  const matches=()=>location.hash===originalPage&&state.mode==='gap'
    &&state.activeAiDeck&&state.gapTopic===originalTopic&&!state.review;
  aiPending=true;
  generationResult=undefined;
  pendingWorkout={kind:'gap',matches};
  updateGenerationStatus();
  const button=view.querySelector('[data-act="ai"][data-val="gap"]');
  if(button){
    button.disabled=true;button.setAttribute('aria-busy','true');
    if(button.dataset.iconOnly)button.setAttribute('aria-label','Создаём подборку…');
    else button.innerHTML='<span>Создаём подборку…</span>';
  }
  let updated=false;
  try{
    const history=[...state.aiGapHistory,...Object.values(s.aiGaps??{}).map(item=>item.sentence)].filter(value=>typeof value==='string'&&value.length<=280).slice(-50);
    const theme=activeTheme();
    const response=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(withCustomAI({kind:'gap-batch',topic:originalTopic,count,history,sentenceStyle:state.sentenceStyle,...(theme?{theme}:{})}))});
    const data=await response.json();
    if(!response.ok){generationFailure(data.error??'Сервер отклонил запрос.',data,matches,sharedExpected);return}
    if(!matches()||session()!==s)return;
    if(!Array.isArray(data.cards)||!data.cards.length||data.cards.length>count){
      generationFailure('Сервер вернул подборку в неверном формате.',data,matches,sharedExpected);return;
    }
    updated=offerGeneratedBatch(data.cards,count,data,matches,sharedExpected,()=>{
      const fresh=build([]);fresh.aiGaps={};
      for(const card of data.cards){const id='ai-gap-'+crypto.randomUUID();fresh.ids.push(id);fresh.aiGaps[id]=card}
      state.aiGapHistory=[...new Set([...history,...data.cards.map(card=>card.sentence)])].slice(-100);
      state.sessions[workoutKey()]=fresh;
      writeState();
    });
  }catch{generationFailure('Не удалось получить ответ сервера. Попробуй ещё раз.',null,matches,sharedExpected)}
  finally{
    void refreshQuota();aiPending=false;
    pendingWorkout=undefined;
    if(page()==='practice')render();
    if(updated&&phoneLayout.matches)view.querySelector('.exercise')?.scrollIntoView({block:'start'});
  }
}
async function generate(kind,auto=false){
  if(!aiEnabled||aiPending)return;
  if(kind==='gap'&&!auto&&state.activeAiDeck&&!state.review)return generateGapBatch();
  const inRules=kind==='examples';
  const batch=kind==='deck';
  const requestedCount=aiCount;
  const s=inRules?null:session();
  const cardId=s?.ids[s.pos];
  const originalPage=location.hash, originalMode=state.mode, originalLevel=state.level, originalPart=state.part;
  const sharedExpected=Boolean(quotaButton&&!usingCustomAI()&&aiSettings?.keySource!=='personal');
  const matches=()=>location.hash===originalPage&&(batch
    ?state.mode!=='gap'&&state.activeAiDeck&&state.level===originalLevel&&state.part===originalPart&&!state.review
    :inRules||state.mode===originalMode&&session()===s&&s.ids[s.pos]===cardId);
  const gapTopic=kind==='gap'?(currentGap(s)?.topic??topicsById.get(state.gapTopic)
    ??grammarTopics[Math.floor(Math.random()*grammarTopics.length)]):null;
  const id=batch?'deck':inRules?(topicsById.get(route()[1])??grammarTopics[0]).id
    :kind==='gap'?gapTopic.id:cardId;
  if(!id)return;
  if(batch&&state.level==='C1'&&!aiC1Capable){note('Для ИИ-подборок C1 требуется обновить сервер.');return}
  if(batch&&(!Number.isInteger(requestedCount)||requestedCount<1||requestedCount>20)){
    note('Укажи количество карточек от 1 до 20.');
    if(!filtersOpen)action('filters');
    view.querySelector('#ai-count')?.focus();
    return;
  }
  if(batch&&state.aiCards.length+requestedCount>800){
    note('Достигнут предел истории подборок. Новая пачка не создана.');
    return;
  }
  if(kind==='gap'&&Object.keys(s.aiGaps??{}).length>=10){
    note('В этой подборке уже десять заданий от ИИ. Открой новую подборку для продолжения.');
    return;
  }
  aiPending=true;
  generationResult=undefined;
  if(batch)pendingWorkout={kind:'deck',matches};
  updateGenerationStatus();
  const setButtonsBusy=busy=>view.querySelectorAll('[data-act="ai"]').forEach(button=>{
    button.disabled=busy;
    button.setAttribute('aria-busy',String(busy));
    if(button.dataset.iconOnly)button.setAttribute('aria-label',busy?'Генерация…':button.dataset.label);
    else button.innerHTML='<span>'+escapeText(busy?'Генерация…':button.dataset.label)+'</span>';
  });
  setButtonsBusy(true);
  let updated=false;
  try{
    const theme=activeTheme();
    const response=await fetch('/api/generate',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(withCustomAI(batch?{
        kind,level:levels.includes(state.level)?state.level:'B1',part:state.part,count:requestedCount,sentenceStyle:state.sentenceStyle,
        ...(theme?{theme}:{}),
        history:state.aiCards.map(card=>[card.word,card.sentence])
      }:{kind,id,sentenceStyle:state.sentenceStyle,...(theme?{theme}:{})}))
    });
    const data=await response.json();
    if(!response.ok){
      generationFailure(data.error??'Сервер отклонил запрос.',data,matches,sharedExpected);
      if(auto)stopAutoGeneration();
      return;
    }
    if(!matches())return;
    if(auto&&(!aiAuto||s.answers[cardId]!==undefined||view.querySelector('.answer-form input')?.value.trim()))return;
    if(batch){
      if(!Array.isArray(data.cards)||!data.cards.length||data.cards.length>requestedCount){
        generationFailure('Сервер вернул подборку в неверном формате.',data,matches,sharedExpected);return;
      }
      updated=offerGeneratedBatch(data.cards,requestedCount,data,matches,sharedExpected,()=>{
        const cards=data.cards.map(card=>{
          const pairs=olderAiOptions(card,originalPart==='phrasal');
          return {...card,...(pairs?{...pairs,part:'verb',phrasal:true}:{}),id:'ai-word-'+crypto.randomUUID()};
        });
        for(const card of cards)bank.set(card.id,card);
        state.aiCards.push(...cards);
        state.aiDeckIds=cards.map(card=>card.id);
        state.aiDeckFilter={level:originalLevel,part:originalPart};
        clearAiDeckSessions();
        filtersOpen=false;
        writeState();
      });
      return;
    }else if(inRules){
      aiExamples.set(id,data.examples);
    }else if(kind==='context'){
      (s.aiContexts??={})[cardId]=data;
      (s.contexts??={})[cardId]='ai';
    }else{
      const exerciseId='ai-gap-'+crypto.randomUUID();
      (s.aiGaps??={})[exerciseId]={...data,topicId:id};
      if(!auto&&s.answers[cardId]!==undefined)s.pos++;
      s.ids.splice(s.pos,auto?1:0,exerciseId);
    }
    writeState();
    updated=true;
  }catch{
    generationFailure('Не удалось получить ответ сервера. Попробуй ещё раз.',null,matches,sharedExpected);
    if(auto)stopAutoGeneration();
  }finally{
    void refreshQuota();
    aiPending=false;
    pendingWorkout=undefined;
    updateGenerationStatus();
    if(updated){
      render();
      if(kind==='gap'&&phoneLayout.matches)view.querySelector('.exercise')?.scrollIntoView({block:'start'});
    }else{
      setButtonsBusy(false);
      maybeGenerate();
    }
  }
}
function action(a,val,el){if(a==='speak-text'){const text=el?.dataset.speak||val;if(text)speak({sentence:text});return}
if(a==='thinking-mode'&&thinkingModes.has(val)){state.thinkingMode=val;thinkingGenStatus='';writeState();render();return}
if(a==='thinking-level-all'){state.thinkingLevel=allLevels;thinkingGenStatus='';writeState();render();return}
if(a==='thinking-en-format'&&['choice','typed'].includes(val)){state.thinkingEnFormat=val;writeState();render();return}
if(a==='thinking-en-answer'){thinkingAnswerEn(Number(val));return}
if(a==='thinking-chunks'){const s=thinkingSession(),card=s.items[s.pos];if(card){s.chunksOpen[card.id]=!s.chunksOpen[card.id];render()}return}
if(a==='thinking-source-ru'){const s=thinkingSession(),card=s.items[s.pos];if(card){s.sourceRuOpen[card.id]=!s.sourceRuOpen[card.id];render()}return}
if(a==='thinking-insert-chunk'){
  const ta=view.querySelector('#thinking-answer');
  const s=thinkingSession(),card=s.items[s.pos];
  if(!ta||!card||!val)return;
  const start=ta.selectionStart??ta.value.length,end=ta.selectionEnd??ta.value.length;
  const before=ta.value.slice(0,start),after=ta.value.slice(end);
  const needBefore=before.length>0&&!/[\s([{"']$/.test(before);
  const needAfter=after.length>0&&!/^[\s.,!?;:)\]}"']/.test(after);
  const insert=(needBefore?' ':'')+val+(needAfter?' ':'');
  const nextVal=(before+insert+after).slice(0,500);
  ta.value=nextVal;
  s.responses[card.id]=nextVal;
  const cursor=Math.min(nextVal.length,before.length+insert.length);
  ta.focus();ta.setSelectionRange(cursor,cursor);
  const counter=document.getElementById('thinking-char-count');
  if(counter)counter.textContent=nextVal.length+' / 500';
  return;
}
if(a==='thinking-reveal'){
  const s=thinkingSession(),card=s.items[s.pos];
  if(!card)return;
  s.revealed[card.id]=!s.revealed[card.id];
  if(s.revealed[card.id]){markThinkingDone(card.id);recordThinkingActivity(s,card.id);writeState()}
  render();return;
}
if(a==='thinking-evaluate'){void thinkingEvaluate();return}
if(a==='thinking-generate-more'){void thinkingGenerate();return}
if(a==='thinking-skip'){
  const s=thinkingSession(),card=s.items[s.pos];
  if(!card)return;
  if(s.mode==='en2en'&&s.answers[card.id]===undefined){thinkingAnswerEn(-1);return}
  s.pos++;render();return;
}
if(a==='thinking-next'){
  const s=thinkingSession();
  if(s.pos<s.items.length)s.pos++;
  render();
  if(!phoneLayout.matches)view.querySelector('#thinking-en-form input, #thinking-answer')?.focus({preventScroll:true});
  return;
}
if(a==='thinking-new'){
  const key=state.thinkingMode+':'+state.thinkingLevel;
  thinkingSessions.set(key,buildThinkingSession(state.thinkingMode,state.thinkingLevel));
  thinkingGenStatus='';
  render();return;
}
if(a==='sound'){if(page()==='practice'&&practiceMode()==='gap'){const ex=currentGap(session());if(ex)speak({sentence:ex.sentence.replace('___',ex.answers[0])});return}const w=bank.get(val);speak(page()==='practice'&&practiceMode()==='flash'?{sentence:w.word}:page()==='practice'?currentContext(w,session()):w.contexts?.[0]??w);return}
if(a==='report'){openCardReport();return}
if(a==='generation-dismiss'){generationResult=undefined;updateGenerationStatus();return}
if(a==='generation-accept'){
  if(!generationResult?.matches()||!generationResult.accept)return;
  generationResult.accept();
  render();
  view.querySelector('.exercise')?.scrollIntoView({block:'start'});
  return;
}
if(a==='daily-review'){
  const previous=state.dailyReview;
  if(!previous||previous.pos>=previous.ids.length){
    const needsPractice=id=>{
      const record=state.records[id];
      return record?.reviewStage===0||(reviewDue(record)===0&&record?.n>record?.ok);
    };
    const ids=wordsDue().sort((a,b)=>Number(needsPractice(b))-Number(needsPractice(a))
      ||reviewDue(state.records[a])-reviewDue(state.records[b])).slice(0,10);
    if(!ids.length){render();return}
    state.dailyReview={...build(ids,state.direction),direction:state.direction,format:state.answerFormat};
    writeState();
  }
  hint=false;
  if(dailySession()){render();view.querySelector('#daily-workout-title')?.focus()}
  else location.hash='practice/review';
  return;
}
if(a==='ai'){void generate(val);return}
if(a==='theme'&&themePresets.some(p=>p[0]===val)){
  const preset=themePresets.find(p=>p[0]===val);
  applyTheme(val);
  if(preset?.[4])applyAccent(preset[4]);
  render();
  return;
}
if(a==='accent'&&/^#[0-9a-f]{6}$/i.test(val)){
  applyAccent(val);
  render();
  return;
}
if(a==='speech-rate'){state.speechRate=state.speechRate<0.8?0.9:0.68;writeState();render();return}
if(a==='daily-goal'){const goal=Number(val);if([10,20,30,50].includes(goal)){state.dailyGoal=goal;writeState();render()}return}
if(a==='dict-filter'&&['all','due','weak'].includes(val)){
  dictFilter=val;
  const el=document.getElementById('entries');
  if(el){el.innerHTML=entries();view.querySelectorAll('[data-act="dict-filter"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.val===val)))}
  else render();
  return;
}
if(a==='export-progress'){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;link.download='wordframe-backup-'+day()+'.json';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  note('Резервная копия скачана.');
  return;
}
if(a==='exit-review'){state.review=null;hint=false;gapRuleOpen=false;writeState();render();return}
if(a==='accept-typed'){
  const s=session(),id=s.ids[s.pos],w=bank.get(id),mode=practiceMode();
  if(!w||!isTranslationMode(mode)||s.answers[id]!==1)return;
  const entered=s.responses?.[id];
  if(!entered)return;
  const reverse=mode==='ru-en',aliasKey=(reverse?'en:':'ru:')+id;
  s.answers[id]=0;
  (s.assessments??={})[id]={kind:'alias'};
  const r=state.records[id];
  if(r){r.ok=Math.min(r.n,(r.ok||0)+1);r.reviewDue=calendarDay();scheduleReview(r,true,calendarDay())}
  const list=Array.isArray(state.customAliases[aliasKey])?state.customAliases[aliasKey]:[];
  const norm=normalizeTranslation(entered);
  if(norm&&!list.some(v=>normalizeTranslation(v)===norm))state.customAliases[aliasKey]=[...list.slice(-4),entered.trim()];
  writeState();render();
  note('Ответ засчитан и добавлен в твои варианты.');
  return;
}
if(a==='clear-ai-theme'){state.aiTheme='';writeState();render();(view.querySelector('#ai-theme-empty')||view.querySelector('#ai-theme'))?.focus();return}
if(a==='ai-theme-preset'){state.aiTheme=activeTheme().toLowerCase()===val.toLowerCase()?'':val;writeState();render();return}
if(a==='sentence-style'){state.sentenceStyle=state.sentenceStyle==='complex'?'standard':'complex';writeState();render();return}
if(a==='infinite'){state.infinite=!state.infinite;writeState();render();return}
if(a==='flip'){
  const s=session();s.flashFlipped=!s.flashFlipped;
  const card=view.querySelector('.flash-card');
  card?.classList.toggle('is-flipped',s.flashFlipped);
  card?.setAttribute('aria-pressed',String(Boolean(s.flashFlipped)));
  card?.setAttribute('aria-label',s.flashFlipped?'Показать слово':'Показать перевод');
  card?.querySelector('.flash-front')?.setAttribute('aria-hidden',String(Boolean(s.flashFlipped)));
  card?.querySelector('.flash-back')?.setAttribute('aria-hidden',String(!s.flashFlipped));
  const actions=view.querySelector('.flash-exercise .actions');
  if(actions)actions.innerHTML=flashActions(s);
  writeState();return;
}
if(a==='flash-rate'){
  const s=session(),id=s.ids[s.pos],rating=Number(val);
  if(!id||![0,1].includes(rating))return;
  if(s.answers[id]===undefined){
    const r=state.records[id]||(state.records[id]={n:0,ok:0});
    s.answers[id]=rating;
    r.n++;
    if(rating===0)r.ok++;
    scheduleReview(r,rating===0,calendarDay());
    state.days[day()]=(state.days[day()]||0)+1;
  }
  s.flashFlipped=false;s.pos++;hint=false;gapRuleOpen=false;filtersOpen=false;
  if(s.pos>=s.ids.length&&state.infinite&&!state.review&&!dailySession()){
    if(state.activeAiDeck){writeState();render();void generate('deck');return}
    state.sessions[workoutKey()]=newWorkout();
  }
  writeState();render();
  if(phoneLayout.matches){const card=view.querySelector('.exercise, .finish');if(card&&card.getBoundingClientRect().top<0)card.scrollIntoView({block:'start'})}
  return;
}
if(a==='source'){
  if(val==='generated'&&!aiEnabled){
    if(aiLocal){location.hash='settings';return}
    note('Сначала настрой ключ на сервере.');
    return;
  }
  state.activeAiDeck=val==='generated';
  state.review=null;
  aiAuto=false;
  if(state.activeAiDeck&&!levels.includes(state.level))state.level='B1';
  writeState();
  render();
  return;
}
if(a==='leave-ai-deck'||a==='resume-ai-deck'){
  state.activeAiDeck=a==='resume-ai-deck';
  state.review=null;
  writeState();
  render();
  return;
}
if(a==='ai-auto'){
  if(aiAuto){
    stopAutoGeneration();
  }else{
    aiAuto=true;
    aiAttempts=new WeakMap();
    view.querySelector('[data-act="ai-auto"]').setAttribute('aria-pressed','true');
    maybeGenerate();
  }
  return;
}
if(a==='custom-ai-off'){
  customAI=null;
  try{sessionStorage.removeItem('wordframe-custom-ai')}catch{}
  aiEnabled=Boolean(aiSettings?.configured);updateQuotaDisplay();render();return;
}
if(a==='settings-retry'){void loadSettings();return}
if(a==='filters'){
  filtersOpen=!filtersOpen;
  view.querySelector('#practice-controls').hidden=!filtersOpen;
  view.querySelector('.setup-toggle').setAttribute('aria-expanded',String(filtersOpen));
  return;
}
if(a==='context'){
  const s=session(),w=bank.get(s.ids[s.pos]),index=val==='ai'?val:Number(val);
  if(!w||(index==='ai'?!s.aiContexts?.[w.id]:!(w.contexts??[w])[index]))return;
  (s.contexts??={})[w.id]=index;
  writeState();
  render();
  view.querySelector('[data-act="context"][aria-pressed="true"]')?.focus({preventScroll:true});
  return;
}
if(a==='answer'||a==='skip'){
  if(a==='skip'||(isTranslationMode(practiceMode())&&practiceFormat()==='choice'))answer(a==='skip'?-1:Number(val));
  return;
}
if(a==='answer-format'){
  if(!['choice','typed'].includes(val))return;
  if(!isTranslationMode(state.mode))state.review=null;
  state.mode=state.direction;
  state.answerFormat=val;
  hint=false;
  gapRuleOpen=false;
  writeState();
  render();
  return;
}
if(a==='level'||a==='part'||a==='mode'){
  const labels=a==='level'?levelLabels:a==='part'?partLabels:modeLabels;
  if(!labels.has(val))return;
  state.review=null;
  state[a]=val;
  if(a==='mode'&&isTranslationMode(val))state.direction=val;
  if((a==='level'||a==='part')&&state.activeAiDeck){
    clearAiDeckSessions();
  }
  hint=false;
  gapRuleOpen=false;
  writeState();
  render();
  const control=a==='mode'?'[data-act="mode"][aria-pressed="true"]':'#practice-'+a;
  view.querySelector(control)?.focus({preventScroll:true});
  return;
}
if(a==='practice-topic'){
  if(!topicsById.has(val))return;
  state.mode='gap';
  state.gapTopic=val;
  state.review=null;
  writeState();
  location.hash='practice';
  window.scrollTo(0,0);
  return;
}
if(a==='save'){
  const i=state.saved.indexOf(val);
  if(i<0)state.saved.unshift(val);else state.saved.splice(i,1);
  const nowSaved=i<0;
  note(nowSaved?'Слово сохранено':'Слово убрано из словаря');
  writeState();
  if(page()==='practice'){
    [...view.querySelectorAll('[data-act="save"]')].filter(b=>b.dataset.val===val).forEach(b=>{
      b.classList.toggle('saved',nowSaved);
      b.setAttribute('aria-pressed',String(nowSaved));
      const label=nowSaved?'Убрать из словаря':'Сохранить в словарь';
      b.setAttribute('aria-label',label);b.title=label;
    });
    const dr=view.querySelector('.daily-review');
    if(dr)dr.outerHTML=dailyReviewPanel();
    return;
  }
  render();return;
}
if(a==='hint')hint=!hint;
if(a==='gap-rule')gapRuleOpen=!gapRuleOpen;
if(a==='dictionary'||a==='practice'){location.hash=a;return}
if(a==='next'){const s=session();if(practiceMode()!=='flash'&&s.answers[s.ids[s.pos]]===undefined)return;s.flashFlipped=false;s.pos++;hint=false;gapRuleOpen=false;filtersOpen=false;
  if(practiceMode()==='listen')window.speechSynthesis?.cancel();
  if(s.pos>=s.ids.length&&state.infinite&&!state.review&&!dailySession()){
    if(state.activeAiDeck){writeState();render();void generate(state.mode==='gap'?'gap':'deck');return}
    state.sessions[workoutKey()]=newWorkout();
  }
}
if(a==='new'){state.review=null;state.sessions[workoutKey()]=newWorkout();hint=false;gapRuleOpen=false}
if(a==='reviewSaved'||a==='reviewWeak'){
  const list=a==='reviewWeak'?weakWordIds():state.saved;
  if(!list.length)return;
  if(state.mode==='gap')state.mode=state.direction;
  state.review=build(a==='reviewWeak'?list.slice(0,10):shuffle(list).slice(0,10));
  hint=false;
  location.hash='practice';
}
if(a==='mistakes'){
  const s=session();
  state.review=build(shuffle(s.ids.filter(id=>s.answers[id]!==0)));
  if(s.aiGaps)state.review.aiGaps=s.aiGaps;
  if(s.aiContexts)state.review.aiContexts=s.aiContexts;
  hint=false;
}
writeState();render();
if(a==='next'&&!phoneLayout.matches)view.querySelector('#translation-answer-form input, #listen-answer-form input')?.focus({preventScroll:true});
if(a==='next'&&phoneLayout.matches){
  const card=view.querySelector('.exercise, .finish');
  if(card.getBoundingClientRect().top<0)card.scrollIntoView({block:'start'});
}}
view.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b&&!b.disabled)action(b.dataset.act,b.dataset.val,b)});
view.addEventListener('input',e=>{if(e.target.id==='search'){q=e.target.value;document.getElementById('entries').innerHTML=entries()}
  if(e.target.id==='thinking-answer'){const s=thinkingSession(),card=s.items[s.pos];if(card)s.responses[card.id]=e.target.value;const c=document.getElementById('thinking-char-count');if(c)c.textContent=e.target.value.length+' / 500'}
  if(e.target.id==='accent-picker'){applyAccent(e.target.value);view.querySelectorAll('.accent-swatch').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.val===e.target.value.toLowerCase())))}
  if(e.target.id==='thinking-ai-theme'){thinkingAiTheme=e.target.value.slice(0,200)}
  if(['translation-answer-form','listen-answer-form'].includes(e.target.form?.id))session().draft=e.target.value;
  if(e.target.id==='ai-count')aiCount=e.target.value===''?NaN:Number(e.target.value);
  if(e.target.id==='ai-theme'||e.target.id==='ai-theme-empty'){
    state.aiTheme=e.target.value.slice(0,200);
    const other=document.getElementById(e.target.id==='ai-theme'?'ai-theme-empty':'ai-theme');
    if(other&&other.value!==state.aiTheme)other.value=state.aiTheme;
    view.querySelectorAll('.ai-theme-clear').forEach(b=>b.hidden=!state.aiTheme);
    view.querySelectorAll('[data-act="ai-theme-preset"]').forEach(b=>b.setAttribute('aria-pressed',String(activeTheme().toLowerCase()===b.dataset.val.toLowerCase())));
    const sum=view.querySelector('.setup-summary');
    if(sum){
      const base=state.mode==='gap'?(topicsById.get(state.gapTopic)?.title??'Все темы'):levelLabels.get(state.level)+' · '+partLabels.get(state.part);
      sum.textContent=state.activeAiDeck&&!state.review&&activeTheme()?base+' · '+activeTheme():base;
    }
    writeState();
  }
});
view.addEventListener('change',e=>{
  const {id,value}=e.target;
  if(['translation-answer-form','listen-answer-form'].includes(e.target.form?.id)){writeState();return}
  if(id==='practice-exercise'){
    action(modeLabels.has(value)?'mode':'answer-format',value);
    view.querySelector('#practice-exercise')?.focus({preventScroll:true});
    return;
  }
  if(id==='gap-count'){
    const count=Number(value);
    if(!Number.isInteger(count)||count<1||count>20){note('Укажи количество от 1 до 20.');e.target.value=state.gapCount;return}
    state.gapCount=count;
    if(!state.activeAiDeck&&!state.review){const current=session();if(!Object.keys(current.answers).length)state.sessions[workoutKey()]=newWorkout();else note('Количество применится к следующей подборке.')}
    writeState();render();view.querySelector('#gap-count')?.focus({preventScroll:true});return;
  }
  if(id==='thinking-level'&&thinkingLevelLabels.has(value)){state.thinkingLevel=value;thinkingGenStatus='';writeState();render();view.querySelector('#thinking-level')?.focus({preventScroll:true});return}
  if(id==='practice-level'&&levelLabels.has(value))return action('level',value);
  if(id==='practice-part'&&partLabels.has(value))return action('part',value);
  if(id==='grammar-page-topic'&&topicsById.has(value))location.hash='grammar/'+value;
  if(id==='gap-topic'&&(value===mixedTopics||topicsById.has(value))){
    state.gapTopic=value;
    state.review=null;
    writeState();
    render();
    view.querySelector('#gap-topic')?.focus({preventScroll:true});
  }
  if(id==='import-progress-file'){
    const file=e.target.files?.[0];
    if(!file)return;
    void file.text().then(text=>{
      const parsed=JSON.parse(text);
      if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||!['records','saved','days','sessions'].some(k=>k in parsed))throw Error('invalid');
      if(!confirm('Заменить текущий прогресс данными из файла?'))return;
      const next=Object.assign({level:'A2',part:allParts,mode:'en-ru',answerFormat:'choice',gapTopic:mixedTopics,saved:[],sessions:{},records:{},days:{},review:null,
        aiCards:[],aiDeckIds:[],activeAiDeck:false,gapCount:6,infinite:false,sentenceStyle:'standard',aiTheme:'',dailyReview:null,
        dailyGoal:10,speechRate:0.9,customAliases:{},thinkingDone:{},thinkingMode:'en2en',thinkingLevel:allLevels,thinkingEnFormat:'choice'},parsed);
      if(Array.isArray(next.thinkingDone))next.thinkingDone=Object.fromEntries(next.thinkingDone.filter(v=>typeof v==='string'&&v).map(id=>[id,1]));
      else if(!next.thinkingDone||typeof next.thinkingDone!=='object')next.thinkingDone={};
      if(!['en2en','situation','frame'].includes(next.thinkingMode))next.thinkingMode='en2en';
      if(![allLevels,'A2','B1','B2','C1'].includes(next.thinkingLevel))next.thinkingLevel=allLevels;
      if(!['choice','typed'].includes(next.thinkingEnFormat))next.thinkingEnFormat='choice';
      if(!levelLabels.has(next.level))next.level='A2';
      if(!partLabels.has(next.part))next.part=allParts;
      if(!modeLabels.has(next.mode))next.mode='en-ru';
      if(next.answerFormat!=='typed')next.answerFormat='choice';
      if(!topicsById.has(next.gapTopic))next.gapTopic=mixedTopics;
      if(!['standard','complex'].includes(next.sentenceStyle))next.sentenceStyle='standard';
      if(typeof next.aiTheme!=='string')next.aiTheme='';else next.aiTheme=next.aiTheme.slice(0,200);
      if(!Number.isInteger(next.gapCount)||next.gapCount<1||next.gapCount>20)next.gapCount=6;
      if(![10,20,30,50].includes(next.dailyGoal))next.dailyGoal=10;
      if(![0.68,0.9].includes(next.speechRate))next.speechRate=0.9;
      if(!Array.isArray(next.saved))next.saved=[];
      if(!Array.isArray(next.aiCards))next.aiCards=[];
      if(!Array.isArray(next.aiDeckIds))next.aiDeckIds=[];
      if(!Array.isArray(next.aiGapHistory))next.aiGapHistory=[];
      for(const key of ['records','days','sessions','customAliases']){
        if(!next[key]||typeof next[key]!=='object'||Array.isArray(next[key]))next[key]={};
      }
      for(const card of next.aiCards){if(card?.id)bank.set(card.id,card)}
      state=next;
      thinkingSessions.clear();
      writeState();render();note('Прогресс восстановлен.');
    }).catch(()=>note('Не удалось прочитать файл резервной копии.')).finally(()=>{e.target.value=''});
  }
});
const normalizeAnswer=value=>value.normalize('NFKC').replace(/[‘’ʼ]/g,"'").trim().toLowerCase()
  .replace(/\s+/g,' ').replace(/[.!?]+$/,'').trimEnd();
const normalizeTranslation=value=>normalizeAnswer(value).replaceAll('ё','е').replace(/[‐‑–—]/g,'-');
const normalizeDictation=value=>normalizeAnswer(value).replace(/(?<!\p{L})'|'(?!\p{L})/gu,'')
  .replace(/[^\p{L}\p{N}']+/gu,' ').trim();
function translationMeanings(translation){
  const meanings=[translation];
  for(const meaning of translation.split(/[;/]/)){
    // A comma may introduce a relative clause instead of a second dictionary gloss.
    const alternatives=/,\s*(?:что|чтобы|когда|как|кто|где|котор[а-я]*)\s/iu.test(meaning)?[meaning]:meaning.split(',');
    for(const alternative of alternatives){
      const gloss=alternative.trim();
      if(gloss)meanings.push(gloss);
      const verbs=gloss.split(' или ');
      if(verbs.length===2&&verbs.every(verb=>/^[а-яё]+(?:ть|ти|чь)(?:ся|сь)?$/iu.test(verb)))meanings.push(...verbs);
    }
  }
  return meanings;
}
// Match aliases against both the English expression and the gloss that identifies its sense.
const translationAliases=new Map([
  ['look after|присмотреть за',{ru:['позаботиться о','позаботиться об','присматривать за'],en:['take care of','care for']}],
  ['put off|отложить',{ru:['перенести','отсрочить'],en:['postpone','delay']}],
  ['choose|выбрать',{ru:['выбирать'],en:['select']}],
  ['fix|починить',{ru:['отремонтировать'],en:['repair']}],
  ['repair|починить',{ru:['отремонтировать'],en:['fix']}],
  ['easy|легкий',{ru:['простой','несложный']}],
  ['give up|сдаваться',{ru:['сдаться','опустить руки']}],
  ['take off|снимать',{ru:['снять'],other:['взлететь','взлетать']}],
  ['pick up|заберем',{ru:['подберём','заедем за'],other:['поднять','поднимать']}],
  ['apply|подать заявку',{ru:['подать заявление','податься','подать документы'],other:['распространяются','применяться','наносить']}],
  ['apply|распространяются',{ru:['действуют','применяются','относятся'],other:['подать заявку','подать заявление','наносить']}],
  ['undermine|подрывают',{ru:['подрывать','подорвать']}],
  ['undermine|подорвать',{ru:['подрывать','ослабить']}],
  ['address|заняться решением',{ru:['решить','заняться проблемой']}],
  ['address|решить',{ru:['заняться решением','устранить']}],
  ['commitment|преданность',{ru:['приверженность']}],
  ['commitment|приверженность',{ru:['преданность']}],
  ['alleviate|облегчить',{ru:['облегчать','смягчить','смягчать']}],
  ['alleviate|облегчать',{ru:['облегчить','смягчить']}]
]);
let knownWords;
function isMinorTypo(entered,expected){
  const actual=entered.split(' '),target=expected.split(' ');
  if(actual.length!==target.length)return false;
  const differences=target.map((word,index)=>index).filter(index=>actual[index]!==target[index]);
  if(differences.length!==1)return false;
  let a=actual[differences[0]],b=target[differences[0]];
  if(b.length<5||!(/^[a-z]+$/.test(a)&&/^[a-z]+$/.test(b)||/^[а-я]+$/u.test(a)&&/^[а-я]+$/u.test(b)))return false;
  knownWords??=new Set(words.flatMap(w=>normalizeTranslation([w.word,w.right,w.sentence,w.translation].join(' '))
    .match(/[a-z]+|[а-я]+/gu)??[]));
  if(knownWords.has(a)||Math.abs(a.length-b.length)>1)return false;
  if(a.length>b.length)[a,b]=[b,a];
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function assessTranslation(card,response,reverse){
  const entered=normalizeTranslation(response);
  const meanings=translationMeanings(card.right);
  const expected=reverse?[card.word]:meanings;
  if(expected.some(value=>normalizeTranslation(value)===entered))return {kind:'exact'};
  const word=normalizeTranslation(card.word);
  const senses=meanings.map(meaning=>translationAliases.get(word+'|'+normalizeTranslation(meaning))).filter(Boolean);
  const aliases=senses.flatMap(sense=>sense[reverse?'en':'ru']??[]);
  if(aliases.some(value=>normalizeTranslation(value)===entered))return {kind:'alias'};
  const custom=(state.customAliases?.[(reverse?'en:':'ru:')+card.id]??[]).filter(Boolean);
  if(custom.some(value=>normalizeTranslation(value)===entered))return {kind:'alias'};
  if(!reverse&&senses.some(sense=>sense.other?.some(value=>normalizeTranslation(value)===entered)))return {kind:'other-sense'};
  const candidates=new Map([...expected,...aliases].map(value=>[normalizeTranslation(value),value]));
  const typo=[...candidates].filter(([value])=>isMinorTypo(entered,value));
  return typo.length===1?{kind:'typo',expected:typo[0][1]}:{kind:'wrong'};
}
view.addEventListener('submit',e=>{
  if(e.target.id==='thinking-ai-gen-form'){
    e.preventDefault();
    void thinkingGenerate();
    return;
  }
  if(e.target.id==='thinking-en-form'){
    e.preventDefault();
    const input=e.target.elements.answer;
    const response=input.value.trim();
    const normalized=normalizeAnswer(response);
    if(!normalized){input.focus();return}
    const s=thinkingSession(),card=s.items[s.pos];
    if(!card||s.mode!=='en2en')return;
    const expected=normalizeAnswer(card.word);
    if(normalized===expected){thinkingAnswerEn(0,response);view.querySelector('[data-act="thinking-next"]')?.focus({preventScroll:true});return}
    if(isMinorTypo(normalized,expected)){thinkingAnswerEn(0,response,{kind:'typo',expected:card.word});view.querySelector('[data-act="thinking-next"]')?.focus({preventScroll:true});return}
    thinkingAnswerEn(1,response);
    view.querySelector('[data-act="thinking-next"]')?.focus({preventScroll:true});
    return;
  }
  if(e.target.id==='ai-theme-empty-form'){
    e.preventDefault();
    void generate(state.mode==='gap'?'gap':'deck');
    return;
  }
  if(e.target.id==='custom-ai-form'){
    e.preventDefault();
    const fields=Object.fromEntries(new FormData(e.target));
    const endpoint=fields.endpoint.trim(),model=fields.model.trim();
    let url;
    try{url=new URL(endpoint)}catch{}
    if(!url||url.protocol!=='https:'||url.port||url.username||url.password||url.search||url.hash||!model){
      note('Укажи публичный HTTPS-адрес и ID модели.');return;
    }
    const key=fields.key.trim()||(endpoint===customAI?.endpoint?customAI.key:'');
    customAI={enabled:true,format:fields.format,endpoint,model,key};
    try{sessionStorage.setItem('wordframe-custom-ai',JSON.stringify(customAI))}catch{}
    aiEnabled=true;updateQuotaDisplay();render();note('Свой API выбран для генерации.');return;
  }
  if(e.target.id==='ai-settings-form'){
    e.preventDefault();
    void saveAiSettings(e.target,e.submitter?.value==='both');
    return;
  }
  const gap=e.target.id==='gap-answer-form'&&practiceMode()==='gap';
  const listen=e.target.id==='listen-answer-form'&&practiceMode()==='listen';
  const translation=e.target.id==='translation-answer-form'&&isTranslationMode(practiceMode())&&practiceFormat()==='typed';
  if(!gap&&!listen&&!translation)return;
  e.preventDefault();
  const input=e.target.elements.answer;
  const response=input.value.trim();
  const normalized=listen?normalizeDictation(response):normalizeAnswer(response);
  if(!normalized){
    input.focus();
    return;
  }
  const s=session();
  const exercise=gap?currentGap(s):bank.get(s.ids[s.pos]);
  if(!exercise)return;
  const assessment=translation?assessTranslation(exercise,response,practiceMode()==='ru-en'):null;
  const correct=gap?exercise.answers.some(expected=>normalizeAnswer(expected)===normalized)
    :listen?normalizeDictation(cleared(currentContext(exercise,s).sentence))===normalized
    :['exact','alias','typo'].includes(assessment.kind);
  answer(correct?0:1,response,assessment&&['alias','typo','other-sense'].includes(assessment.kind)?assessment:null);
  view.querySelector('[data-act="next"]')?.focus({preventScroll:true});
});
window.addEventListener('hashchange',e=>{
  q='';
  dictFilter='all';
  hint=false;
  render();
  if(dailySession())view.querySelector('#daily-workout-title')?.focus();
  else if(e.oldURL?.endsWith('#practice/review')&&page()==='practice')view.querySelector('#daily-review-title')?.focus();
  if(page()==='grammar'||e.oldURL?.split('#')[1]?.startsWith('grammar'))window.scrollTo(0,0);
});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&page()==='thinking'&&e.target?.id==='thinking-answer'){
    e.preventDefault();
    if(thinkingCanUseAI())void thinkingEvaluate();else action('thinking-reveal');
    return;
  }
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target.matches?.('input,textarea,select'))return;
  if(page()==='thinking'){
    const s=thinkingSession(),card=s.items[s.pos];
    if(!card||s.mode!=='en2en')return;
    const answered=s.answers[card.id]!==undefined;
    if(!answered&&state.thinkingEnFormat==='choice'&&/^[1-4]$/.test(e.key)){
      e.preventDefault();
      thinkingAnswerEn((s.layouts[card.id]??[0,1,2,3])[Number(e.key)-1]);
    }else if(answered&&e.key==='Enter'&&!e.target.closest?.('button,a')){
      e.preventDefault();action('thinking-next');
    }else if(answered&&e.code==='KeyR'){
      e.preventDefault();speak({sentence:String(card.clue||'').replace('___',card.word)});
    }
    return;
  }
  if(page()!=='practice')return;
  const s=session(),id=s.ids[s.pos];
  if(!id)return;
  const mode=practiceMode();
  if(isTranslationMode(mode)&&practiceFormat()==='choice'&&/^[1-4]$/.test(e.key)){
    e.preventDefault();
    answer(s.layouts[id][Number(e.key)-1]);
  }else if(mode==='flash'&&s.flashFlipped&&/^[12]$/.test(e.key)){
    e.preventDefault();
    action('flash-rate',e.key==='1'?'1':'0');
  }else if(e.code==='Space'&&!e.target.closest?.('button,a')){
    if(mode==='flash'){e.preventDefault();action('flip')}
    else if(mode==='listen'||(isTranslationMode(mode)&&(mode==='en-ru'||s.answers[id]!==undefined))){e.preventDefault();action('sound',id)}
  }else if(e.code==='KeyH'){
    if(mode==='gap'){e.preventDefault();action('gap-rule')}
    else if(isTranslationMode(mode)&&mode!=='ru-en'&&contextIndex(bank.get(id),s)!=='ai'&&bank.get(id)?.hint&&s.answers[id]===undefined){e.preventDefault();action('hint')}
  }else if(e.code==='KeyS'&&mode!=='gap'){
    e.preventDefault();action('save',id);
  }else if(e.code==='KeyR'&&(mode!=='gap'||s.answers[id]!==undefined)){
    e.preventDefault();action('sound',id);
  }else if(e.key==='Enter'&&!e.target.closest?.('button,a')){
    if(mode==='flash'&&!s.flashFlipped){e.preventDefault();action('flip')}
    else if(s.answers[id]!==undefined){e.preventDefault();action('next')}
  }
});
render();

function closeGloss(){
  if(!activeGloss)return;
  activeGloss.classList.remove('chosen');
  activeGloss.setAttribute('aria-pressed','false');
  activeGloss.removeAttribute('aria-describedby');
  glossBubble.hidden=true;
  activeGloss=null;
}
function positionGloss(){
  if(!activeGloss)return;
  const anchor=activeGloss.getBoundingClientRect();
  const {clientWidth,clientHeight}=document.documentElement;
  if(anchor.bottom<=0||anchor.top>=clientHeight){
    closeGloss();
    return;
  }
  const {width,height}=glossBubble.getBoundingClientRect();
  const gap=9, margin=8, center=anchor.left+anchor.width/2;
  const left=Math.max(margin,Math.min(center-width/2,clientWidth-width-margin));
  const fitsAbove=anchor.top>=height+gap+margin;
  const above=fitsAbove||anchor.top>clientHeight-anchor.bottom;
  const top=above?anchor.top-height-gap:anchor.bottom+gap;
  glossBubble.style.left=left+'px';
  glossBubble.style.top=Math.max(margin,Math.min(top,clientHeight-height-margin))+'px';
  glossBubble.style.setProperty('--arrow-x',Math.max(10,Math.min(width-10,center-left))+'px');
  glossBubble.classList.toggle('below-word',!above);
}
document.addEventListener('click',e=>{
  const button=e.target.closest('.lookup');
  const wasActive=button===activeGloss;
  closeGloss();
  if(!button||wasActive)return;
  let text;
  const exampleItem=button.closest('[data-ai-example]');
  if(exampleItem){
    const active=topicsById.get(route()[1])??grammarTopics[0];
    text=aiExamples.get(active.id)?.[Number(exampleItem.dataset.aiExample)]?.[2]?.[Number(button.dataset.gloss)];
  }else if(practiceMode()==='gap'){
    const exercise=currentGap(session());
    text=button.dataset.gloss==='answer'?exercise?.answerGloss:exercise?.glosses?.[Number(button.dataset.gloss)];
  }else{
    const s=session(),w=bank.get(s.ids[s.pos]);
    const translations=currentContext(w,s).glosses??glosses[w.sentence];
    text=button.dataset.gloss==='target'?w.right:translations[Number(button.dataset.gloss)];
  }
  if(!text)return;
  activeGloss=button;
  glossBubble.textContent=text;
  glossBubble.hidden=false;
  positionGloss();
  if(!activeGloss)return;
  button.classList.add('chosen');
  button.setAttribute('aria-pressed','true');
  button.setAttribute('aria-describedby',glossBubble.id);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeGloss()});
view.addEventListener('focusout',e=>{if(e.target===activeGloss)closeGloss()});
window.addEventListener('scroll',positionGloss,{passive:true});
window.addEventListener('resize',positionGloss);
if(account)void loadSettings();


})().catch(error=>{console.error(error);document.body.insertAdjacentHTML("afterbegin","<p>Не удалось открыть Wordframe. Обнови страницу.</p>")});
