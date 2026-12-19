(() => {
'use strict';
const APK_VERSION=32,WEB_VERSION=14,APP_VERSION_NAME='1.15.1',APK_URL='https://raw.githubusercontent.com/nikitasibis5-web/Messenger/main/downloads/PigeonMail.apk?v=1.15.1',VERSION_URL='https://nikitasibis5-web.github.io/Messenger/version.json',KEY='cf_studio_apps_v1';
const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const themes=[['neon','Неон','#071323','#0d2038','#20d9ff'],['matrix','Матрица','#020b06','#07170c','#35e875'],['sakura','Сакура','#1b0c1a','#2a1429','#ff8ac6'],['dracula','Дракула','#171421','#242033','#bd93f9'],['coffee','Кофе','#17100b','#2b1d14','#d9a066'],['amoled','AMOLED','#000','#101014','#fff'],['mint','Мята','#071714','#102822','#61e6bd'],['crimson','Рубин','#17070d','#2a0d18','#ff4568'],['lavender','Лаванда','#171327','#27203f','#c6a8ff'],['arctic','Арктика','#07151d','#102a38','#70e1ff'],['terminal','Терминал','#030a0a','#0b1717','#39ffb6'],['royal','Королевская','#100a20','#20143a','#f0c66e'],['coral','Коралл','#1b100f','#30201e','#ff927e'],['steel','Сталь','#10151b','#1c2732','#9ac5e8'],['reverse-flash','Обратный Флэш','#160309','#310814','#ff173d'],['flash','Флэш','#160f02','#302006','#ffd21f']];
let themeCss='';themes.forEach(t=>{themeCss+='[data-theme="'+t[0]+'"]{--bg:'+t[2]+';--surface:'+t[3]+';--surface2:'+t[3]+';--text:#f2f5fb;--text2:#a4b2c2;--primary:'+t[4]+';--primary2:'+t[4]+';--accent:'+t[4]+';--border:'+t[4]+'44}\n';});
const style=document.createElement('style');style.textContent=themeCss+'\n.cf-studio-card{display:flex;align-items:center;gap:12px;padding:14px;margin:10px 8px;border:1px solid var(--border);border-radius:16px;background:var(--surface2);cursor:pointer}.cf-studio-card .cf-ico{width:44px;height:44px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(135deg,var(--primary),var(--accent));font-size:22px}.cf-studio-card b{display:block}.cf-studio-card small,.cf-note{color:var(--text2);font-size:12px}#cf-studio-modal{position:fixed;inset:0;z-index:1200;background:var(--bg);display:none;flex-direction:column;padding:calc(12px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom));gap:10px}#cf-studio-modal.open{display:flex}#cf-studio-modal input,#cf-studio-modal textarea{width:100%;border:1px solid var(--border);border-radius:11px;padding:11px;background:var(--surface2);color:var(--text);font:inherit}#cf-studio-modal textarea{min-height:180px;flex:1;resize:vertical;font-family:monospace;font-size:12px;line-height:1.45}#cf-studio-modal .cf-actions{display:flex;gap:8px;flex-wrap:wrap}#cf-studio-modal button{padding:10px 13px;border-radius:10px;background:var(--surface2);border:1px solid var(--border);font-weight:700}#cf-studio-modal button.primary{background:var(--primary);color:white}#cf-studio-modal iframe{width:100%;height:34vh;border:1px solid var(--border);border-radius:12px;background:white}#cf-update-banner{position:fixed;z-index:1100;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));display:none;padding:14px;border:1px solid var(--accent);border-radius:16px;background:var(--surface);box-shadow:0 12px 40px #0008}#cf-update-banner.open{display:block}#cf-update-banner .cf-actions{display:flex;gap:8px;margin-top:10px}#cf-update-banner button{padding:9px 12px;border-radius:10px;background:var(--primary);color:white;font-weight:700}#cf-update-banner button.secondary{background:var(--surface2);color:var(--text)}.cf-theme-opt{height:44px;border-radius:10px;border:2px solid transparent;display:flex;align-items:center;justify-content:center;color:white;font-size:11px;font-weight:800;cursor:pointer}';document.head.appendChild(style);
const speedsterFx=document.createElement('style');
speedsterFx.textContent=`
html[data-theme="reverse-flash"]{--bg:#100309;--surface:#210711;--surface2:#300b18;--text:#ffe9ed;--text2:#d49aa7;--primary:#f3133e;--primary2:#ff3157;--accent:#ff173d;--border:rgba(255,23,61,.38)}
html[data-theme="flash"]{--bg:#100d03;--surface:#211906;--surface2:#302407;--text:#fff8df;--text2:#d7c58c;--primary:#f3bd12;--primary2:#ffe04b;--accent:#ffd21f;--border:rgba(255,210,31,.38)}
#pigeon-speedster-fx{position:fixed;inset:0;pointer-events:none;z-index:0;overflow:hidden;opacity:0;transition:opacity .2s}
html[data-theme="reverse-flash"] #pigeon-speedster-fx,html[data-theme="flash"] #pigeon-speedster-fx{opacity:1}
#pigeon-speedster-fx svg{position:absolute;width:100%;height:100%;inset:0;overflow:visible}
#pigeon-speedster-fx .bolt{fill:none;stroke:var(--accent);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 5px var(--accent)) drop-shadow(0 0 15px var(--accent));stroke-dasharray:240;stroke-dashoffset:240;animation:pm-bolt-draw 1.15s linear infinite,pm-bolt-flash 1.15s steps(1,end) infinite}
#pigeon-speedster-fx .bolt.b2{animation-delay:.42s;stroke-width:2}
#pigeon-speedster-fx .bolt.b3{animation-delay:.78s;stroke-width:1.7}
#pigeon-speedster-fx svg.hand{position:absolute;width:min(34vw,190px);height:auto;right:5%;bottom:12%;filter:drop-shadow(0 0 12px #ff173d);transform-origin:72% 78%;animation:pm-hand-twitch .028s steps(2,end) infinite}
#app-screen{position:relative;z-index:1}
html[data-theme="flash"] #pigeon-speedster-fx .hand{display:none}
html[data-theme="reverse-flash"] #pigeon-speedster-fx .bolt{stroke:#ff173d}
html[data-theme="flash"] #pigeon-speedster-fx .bolt{stroke:#ffe044}
html[data-theme="reverse-flash"] #pigeon-speedster-fx .bolt{opacity:.55}
.msg-wrapper{animation:pm-message-arrive .28s cubic-bezier(.2,.8,.2,1) both}
@keyframes pm-message-arrive{from{opacity:0;transform:translateY(13px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes pm-bolt-draw{0%{stroke-dashoffset:240;opacity:0}12%{opacity:1}55%{stroke-dashoffset:0;opacity:1}70%{opacity:.95}100%{stroke-dashoffset:-240;opacity:0}}
@keyframes pm-bolt-flash{0%,100%{filter:drop-shadow(0 0 3px var(--accent))}15%,20%,48%{filter:drop-shadow(0 0 12px var(--accent)) drop-shadow(0 0 26px var(--accent))}}
@keyframes pm-hand-twitch{0%{transform:translate(0,0) rotate(-1.4deg)}25%{transform:translate(2px,-1px) rotate(1.2deg)}50%{transform:translate(-1px,1px) rotate(-1deg)}75%{transform:translate(1px,2px) rotate(1.5deg)}100%{transform:translate(0,0) rotate(-1.4deg)}}
@media(prefers-reduced-motion:reduce){#pigeon-speedster-fx .bolt,#pigeon-speedster-fx .hand,.msg-wrapper{animation:none!important}}
`;
document.head.appendChild(speedsterFx);
function mountSpeedsterFx(){
 let fx=document.getElementById('pigeon-speedster-fx');
 if(!fx){fx=document.createElement('div');fx.id='pigeon-speedster-fx';fx.setAttribute('aria-hidden','true');
 fx.innerHTML='<svg viewBox="0 0 1000 1000" preserveAspectRatio="none"><path class="bolt b1" d="M70 -40 L190 120 L145 180 L275 310 L220 385 L380 520 L320 590 L520 760 L455 830 L610 1040"/><path class="bolt b2" d="M720 -30 L650 95 L710 155 L590 280 L640 345 L520 470 L575 535 L430 690"/><path class="bolt b3" d="M980 150 L850 260 L900 320 L770 440 L820 500 L700 620"/></svg><svg class="hand" viewBox="0 0 220 220" aria-hidden="true"><path fill="#f2b5b0" stroke="#7d0b25" stroke-width="8" stroke-linejoin="round" d="M72 196c-15-5-23-18-28-34L20 111c-7-15 13-29 25-15l23 25-5-83c-1-20 27-23 30-3l7 62 4-77c1-21 31-20 32 1l2 76 8-61c3-20 31-16 30 5l-3 72 11-35c7-19 33-9 27 11l-19 74c-7 27-25 43-52 45z"/></svg>';
 document.body.appendChild(fx);
 }
 const on=['flash','reverse-flash'].includes(document.documentElement.getAttribute('data-theme'));
 fx.style.display=on?'block':'none';
}
new MutationObserver(mountSpeedsterFx).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountSpeedsterFx,{once:true});else mountSpeedsterFx();
document.addEventListener('click',function(ev){
 const btn=ev.target.closest('.theme-opt,.cf-theme-opt');
 if(!btn)return;
 const name=btn.dataset.theme;
 if(name&&typeof window.applyTheme==='function'){window.applyTheme(name);mountSpeedsterFx();}
},true);
function readApps(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return []}}function writeApps(a){localStorage.setItem(KEY,JSON.stringify(a.slice(0,30)))}
function starter(n,d){return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(n)+'</title><style>body{font:16px system-ui;background:#10172a;color:white;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px}main{padding:24px;background:#ffffff12;border:1px solid #ffffff33;border-radius:20px;width:min(100%,500px)}button{padding:12px 16px;border:0;border-radius:10px;background:#7257ff;color:white;font-weight:bold}#count{font-size:40px}</style><main><h1>'+esc(n)+'</h1><p>'+esc(d)+'</p><div id="count">0</div><button id="add">Нажми меня</button></main><script>let n=0;add.onclick=()=>count.textContent=++n;<\/script>'}
let currentId=null;
function toastMsg(t){if(typeof window.toast==='function')window.toast(t,'success');else alert(t)}
function preview(){const f=$('#cf-studio-preview');if(!f)return;f.setAttribute('sandbox','allow-scripts');f.srcdoc="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'\">"+$('#cf-studio-code').value}
function listApps(){const box=$('#cf-studio-list'),a=readApps();if(!box)return;box.innerHTML=a.length?a.map(x=>'<button data-app="'+esc(x.id)+'">'+esc(x.name)+'</button>').join(''):'<span class="cf-note">Сохранённых приложений пока нет.</span>';box.querySelectorAll('[data-app]').forEach(b=>b.onclick=()=>openApp(b.dataset.app))}
function openApp(id){const a=readApps(),x=a.find(v=>v.id===id);currentId=x?x.id:null;$('#cf-studio-title').value=x?x.name:'Моё приложение';$('#cf-studio-prompt').value=x?x.prompt:'';$('#cf-studio-code').value=x?x.html:starter('Моё приложение','Создано в Pigeon Mail Studio');$('#cf-studio-modal').classList.add('open');listApps();preview()}
function saveApp(){const a=readApps(),id=currentId||'app_'+Date.now(),x={id,name:$('#cf-studio-title').value.trim()||'Моё приложение',prompt:$('#cf-studio-prompt').value,html:$('#cf-studio-code').value};if(x.html.length>500000)return alert('Максимальный размер HTML — 500 КБ.');const i=a.findIndex(v=>v.id===id);if(i<0)a.unshift(x);else a[i]=x;writeApps(a);currentId=id;listApps();toastMsg('Приложение сохранено')}
function generate(){const n=$('#cf-studio-title').value.trim()||'Моё приложение',p=$('#cf-studio-prompt').value.toLowerCase();let h=starter(n,p||'Создано в Pigeon Mail Studio');if(p.includes('калькулятор'))h='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:18px system-ui;background:#10172a;color:white;display:grid;place-items:center;min-height:100vh}.box{padding:22px;background:#202b45;border-radius:20px}input,button{padding:12px;margin:4px;border:0;border-radius:10px}button{background:#7257ff;color:white}</style><div class="box"><h2>'+esc(n)+'</h2><input id="a" type="number" placeholder="Число 1"><input id="b" type="number" placeholder="Число 2"><button onclick="out.textContent=Number(a.value)+Number(b.value)">Сложить</button><button onclick="out.textContent=Number(a.value)*Number(b.value)">Умножить</button><h2 id="out">Ответ</h2></div>';else if(p.includes('список')||p.includes('задач'))h='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px system-ui;background:#10172a;color:white;padding:24px}input,button{padding:12px;border:0;border-radius:10px}button{background:#7257ff;color:white}li{padding:10px;background:#202b45;margin:8px;border-radius:10px}</style><h1>'+esc(n)+'</h1><input id="task" placeholder="Новая задача"><button onclick="if(task.value){let li=document.createElement(String.fromCharCode(108,105));li.textContent=task.value;li.onclick=()=>li.remove();list.append(li);task.value=\"\"}">Добавить</button><ul id="list"></ul>';$('#cf-studio-code').value=h;currentId=null;preview()}
function addStudio(){if($('#cf-studio-modal'))return;const m=document.createElement('section');m.id='cf-studio-modal';m.innerHTML='<div style="display:flex;align-items:center;gap:10px"><button id="cf-studio-close">←</button><div><b>Pigeon Mail Studio</b><div class="cf-note">Создавай мини-приложения из HTML/CSS/JS</div></div></div><input id="cf-studio-title" placeholder="Название приложения"><input id="cf-studio-prompt" placeholder="Опиши: калькулятор, список задач или свой HTML"><div class="cf-actions"><button class="primary" id="cf-studio-generate">Создать шаблон</button><button id="cf-studio-run">▶ Запустить</button><button id="cf-studio-save">Сохранить</button><button id="cf-studio-new">Новое</button></div><textarea id="cf-studio-code" spellcheck="false"></textarea><iframe id="cf-studio-preview" title="Предпросмотр" sandbox="allow-scripts"></iframe><div class="cf-note">Изолированный предпросмотр. Это локальный конструктор шаблонов, не облачная ИИ-модель. Не вставляй неизвестный код.</div><div id="cf-studio-list" class="cf-actions"></div>';document.body.appendChild(m);$('#cf-studio-close').onclick=()=>m.classList.remove('open');$('#cf-studio-generate').onclick=generate;$('#cf-studio-run').onclick=preview;$('#cf-studio-save').onclick=saveApp;$('#cf-studio-new').onclick=()=>openApp(null)}
function updateUi(){if(!(window.CyberForceNative&&window.CyberForceNative.isNative))return;const apkRow=$('#cf-apk-download-row');if(apkRow)apkRow.remove();if($('#cf-update-banner'))return;const b=document.createElement('div');b.id='cf-update-banner';b.innerHTML='<b>Доступно обновление Pigeon Mail</b><div class="cf-note">Новая версия доступна. Android попросит подтвердить установку.</div><div class="cf-actions"><button id="cf-update-now">Обновить</button><button class="secondary" id="cf-update-later">Позже</button></div>';document.body.appendChild(b);$('#cf-update-later').onclick=()=>b.classList.remove('open');$('#cf-update-now').onclick=async()=>{try{if(window.CyberForceNative&&window.CyberForceNative.openExternal)await window.CyberForceNative.openExternal(APK_URL);else window.open(APK_URL,'_blank')}catch(e){window.location.href=APK_URL}}}
function compareAppVersions(a,b){const x=String(a||'0').split('.').map(n=>parseInt(n,10)||0),y=String(b||'0').split('.').map(n=>parseInt(n,10)||0);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0?1:-1;}return 0;}
async function checkUpdate(){if(!(window.CyberForceNative&&window.CyberForceNative.isNative))return;try{
const r=await fetch(VERSION_URL+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;
const v=await r.json();let installed=APP_VERSION_NAME,info={};
try{info=await window.CyberForceNative.getAppInfo?.()||{};if(info.version)installed=info.version;}catch(e){}
const latest=String(v.versionName||APP_VERSION_NAME);
const installedBuild=Number(info.build||0),latestBuild=Number(v.versionCode||0);
const needsUpdate=latestBuild>0&&installedBuild>0?latestBuild>installedBuild:compareAppVersions(latest,installed)>0;
const banner=$('#cf-update-banner');
if(needsUpdate)banner?.classList.add('open');else banner?.classList.remove('open');
}catch(e){console.warn('Pigeon Mail update check skipped:',e);}}

function mount(){if(window.CyberForceNative&&window.CyberForceNative.isNative){const apkRow=$('#cf-apk-download-row');if(apkRow)apkRow.remove();}const d=$('[onclick="downloadApp()"]');if(d)d.remove();const a=$('#cyberforce-apk-download');if(a)a.remove();const ins=$('#btn-install-app');if(ins)ins.remove();const grid=$('#modal-themes .theme-grid');if(grid&&!grid.dataset.cfExtra){grid.dataset.cfExtra='1';themes.forEach(t=>{const e=document.createElement('button');e.className='cf-theme-opt';e.dataset.theme=t[0];e.textContent=t[1];e.style.background='linear-gradient(135deg,'+t[3]+','+t[4]+')';e.onclick=()=>window.applyTheme&&window.applyTheme(t[0]);grid.appendChild(e)})}['ct-bg','ct-surface','ct-surface2','ct-text','ct-text2','ct-primary','ct-accent'].forEach(id=>{const el=$('#'+id);if(el&&!el.dataset.cfLive){el.dataset.cfLive='1';el.addEventListener('input',()=>{const map={'ct-bg':'--bg','ct-surface':'--surface','ct-surface2':'--surface2','ct-text':'--text','ct-text2':'--text2','ct-primary':'--primary','ct-accent':'--accent'};document.documentElement.style.setProperty(map[id],el.value);});}});const card=document.createElement('div');card.className='cf-studio-card';card.id='cf-studio-card';card.innerHTML='<div class="cf-ico">🧩</div><div><b>Pigeon Mail Studio</b><small>Создавай и запускай свои HTML-приложения</small></div><span style="margin-left:auto">›</span>';card.onclick=()=>openApp(null);const s=[...document.querySelectorAll('.section-label')].find(x=>/данные и файл/i.test(x.textContent));if(s&&!$('#cf-studio-card'))s.parentNode.insertBefore(card,s.nextSibling);addStudio();updateUi()}
window.CFStudio={open:()=>openApp(null)};window.CF_APP_VERSION=APK_VERSION;window.CF_WEB_VERSION=WEB_VERSION;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{mount();setTimeout(checkUpdate,1800)});else{mount();setTimeout(checkUpdate,1800)}
})();

// CyberForce 1.5: better theme editor and HTML Studio tools.
(function(){
  const $ = (s,r=document)=>r.querySelector(s);
  function themeValue(id,fallback){const el=$('#'+id);return el&&el.value||fallback;}
  window.saveCustomTheme=function(){
    const c=$('#theme-canvas');
    const data={
      bg:themeValue('ct-bg','#0a0a0f'),
      surface:themeValue('ct-surface','#13131a'),
      surface2:themeValue('ct-surface2','#1a1a24'),
      text:themeValue('ct-text','#e8e8f0'),
      text2:themeValue('ct-text2','#8888a0'),
      primary:themeValue('ct-primary','#6c5ce7'),
      accent:themeValue('ct-accent','#00d2ff'),
      wallpaper:c&&c.toDataURL('image/jpeg',.72)
    };
    state.settings.customTheme=data;
    saveSettings();
    applyTheme('custom');
    toast('Твоя тема сохранена! 🎨','success');
    closeModal('modal-themes');
  };
  function addStudioTools(){
    const actions=$('#cf-studio-modal .cf-actions');
    if(!actions||$('#cf-studio-import'))return;
    const imp=document.createElement('button');
    imp.id='cf-studio-import';imp.textContent='Импорт HTML';
    const exp=document.createElement('button');
    exp.id='cf-studio-export';exp.textContent='Экспорт HTML';
    const file=document.createElement('input');
    file.type='file';file.accept='.html,.htm,text/html';file.hidden=true;file.id='cf-studio-file';
    actions.append(imp,exp,file);
    imp.onclick=()=>file.click();
    file.onchange=async()=>{
      const f=file.files&&file.files[0];file.value='';if(!f)return;
      if(f.size>500000)return alert('Файл больше 500 КБ.');
      $('#cf-studio-code').value=await f.text();
      $('#cf-studio-title').value=f.name.replace(/\.html?$/i,'')||'Моё приложение';
      currentPreview(); 
    };
    exp.onclick=()=>{
      const blob=new Blob([$('#cf-studio-code').value],{type:'text/html;charset=utf-8'});
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download=($('#cf-studio-title').value.trim()||'pigeon-mail-app').replace(/[^\p{L}\p{N}_-]+/gu,'-')+'.html';
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    };
  }
  function currentPreview(){const f=$('#cf-studio-preview');if(f){f.setAttribute('sandbox','allow-scripts');f.srcdoc=$('#cf-studio-code').value;}}
  const oldMount=window.CFStudio&&window.CFStudio.open;
  const observer=new MutationObserver(()=>{if($('#cf-studio-modal')){addStudioTools();}});
  observer.observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('DOMContentLoaded',addStudioTools);
  setTimeout(addStudioTools,700);
  window.CFStudio=window.CFStudio||{};
  window.CFStudio.importHtml=()=>$('#cf-studio-file')?.click();
})();


/* Convert interface emoji to SVG; keep emojis inside actual chat bubbles as sent by users. */
(function(){
 const base='https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/';
 const css=document.createElement('style');
 css.textContent='.emoji{width:1.15em;height:1.15em;display:inline-block;vertical-align:-.18em;object-fit:contain}';
 document.head.appendChild(css);
 function allowed(node){
  const p=node.parentElement;
  return !!p&&!p.closest('input,textarea,select,option,script,style,svg,[contenteditable="true"],.bubble,.emoji-only,.reaction-tag');
 }
 function parseText(node){
  if(!allowed(node)||!window.twemoji)return;
  const html=window.twemoji.parse(node.nodeValue,{folder:'svg',ext:'.svg',base});
  if(html===node.nodeValue)return;
  const t=document.createElement('template');t.innerHTML=html;node.replaceWith(t.content);
 }
 function parse(root){
  if(!root||!window.twemoji)return;
  if(root.nodeType===Node.TEXT_NODE){parseText(root);return;}
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];let n;
  while((n=walker.nextNode()))if(allowed(n)&&/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(n.nodeValue))nodes.push(n);
  nodes.forEach(parseText);
 }
 function start(){
  parse(document.body);
  new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(n=>{
   if(n.nodeType===Node.TEXT_NODE)parseText(n);
   else if(n.nodeType===Node.ELEMENT_NODE&&!n.matches('img,svg,input,textarea,select,script,style'))parse(n);
  }))).observe(document.body,{childList:true,subtree:true});
 }
 if(window.twemoji){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();}
 else window.addEventListener('load',start,{once:true});
})();

/* Pigeon Mail 1.14.4: theme repair, SVG retry, phone normalization and demo calls. */
(() => {
 'use strict';
 const $=(s,r=document)=>r.querySelector(s),root=document.documentElement;
 const oldApply=window.applyTheme;
 if(typeof oldApply==='function'){
  window.applyTheme=function(name){
   const result=oldApply.call(window,name);
   root.setAttribute('data-theme',name);
   if(document.body)document.body.setAttribute('data-theme',name);
   document.querySelectorAll('.theme-opt,.cf-theme-opt').forEach(b=>b.classList.toggle('active',b.dataset.theme===name));
   return result;
  };
 }
 function fixThemes(){
  const grid=$('#modal-themes .theme-grid');if(!grid)return;
  [['reverse-flash','Обратный Флэш','#310814','#ff173d'],['flash','Флэш','#302006','#ffd21f']].forEach(t=>{
   let b=grid.querySelector('[data-theme="'+t[0]+'"]');
   if(!b){b=document.createElement('button');b.type='button';b.className='theme-opt cf-theme-opt';b.dataset.theme=t[0];b.textContent=t[1];b.style.background='linear-gradient(135deg,'+t[2]+','+t[3]+')';grid.appendChild(b);}
   b.onclick=ev=>{ev.preventDefault();ev.stopPropagation();window.applyTheme&&window.applyTheme(t[0]);};
  });
  const active=state.profile&&state.profile.theme||root.getAttribute('data-theme')||'cyber';
  document.querySelectorAll('.theme-opt,.cf-theme-opt').forEach(b=>b.classList.toggle('active',b.dataset.theme===active));
 }
 function restoreTheme(){
  const name=state.profile&&state.profile.theme||root.getAttribute('data-theme')||'cyber';
  if(window.applyTheme)window.applyTheme(name);
  root.setAttribute('data-theme',name);
  if(document.body)document.body.setAttribute('data-theme',name);
  fixThemes();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restoreTheme,{once:true});
 else restoreTheme();
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('#modal-themes [data-theme]');if(!b)return;
  if(window.applyTheme){ev.preventDefault();window.applyTheme(b.dataset.theme);}
 },true);

 window.normalizePhoneInput=function(cc,raw){
  const value=String(raw||'').trim();if(!value)return '';
  if(value.startsWith('+'))return value.replace(/\D/g,'').slice(0,15);
  if(value.startsWith('00'))return value.slice(2).replace(/\D/g,'').slice(0,15);
  let digits=value.replace(/\D/g,'');const code=String(cc||'').replace(/\D/g,'');
  if(code==='7'){
   if(digits.length===11&&digits[0]==='8')digits='7'+digits.slice(1);
   if(digits.length===10)digits='7'+digits;
   if(digits.length===11&&digits[0]==='7')return digits;
  }
  if(code&&digits.startsWith(code)&&digits.length>=code.length+7)return digits.slice(0,15);
  if(code&&digits.length>=7)return (code+digits.replace(/^0+/, '')).slice(0,15);
  return digits.slice(0,15);
 };

 /* SVG emoji loader: wait for a real script load, then observe dynamically created UI. */
 const svgCss=document.createElement('style');
 svgCss.textContent='img.emoji{width:1.18em;height:1.18em;display:inline-block;vertical-align:-.2em;object-fit:contain}.emoji-cell img.emoji{width:1.35em;height:1.35em}';
 document.head.appendChild(svgCss);
 let emojiObserver=null;
 function allowedEmoji(node){
  const p=node.parentElement;
  return !!p&&!p.closest('input,textarea,select,option,script,style,svg,[contenteditable="true"],.bubble,.emoji-only,.reaction-tag,.message-content');
 }
 function parseEmoji(node){
  if(!window.twemoji||!allowedEmoji(node)||!/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(node.nodeValue||''))return;
  try{
   const html=window.twemoji.parse(node.nodeValue,{folder:'svg',ext:'.svg',base:'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/'});
   if(html!==node.nodeValue){const t=document.createElement('template');t.innerHTML=html;node.replaceWith(t.content);}
  }catch(_){}
 }
 function parseTree(rootNode){
  if(!window.twemoji||!rootNode)return;
  if(rootNode.nodeType===Node.TEXT_NODE){parseEmoji(rootNode);return;}
  const w=document.createTreeWalker(rootNode,NodeFilter.SHOW_TEXT),nodes=[];let n;
  while((n=w.nextNode()))if(allowedEmoji(n))nodes.push(n);
  nodes.forEach(parseEmoji);
 }
 function startSvg(){
  if(!window.twemoji||!document.body)return;
  parseTree(document.body);
  if(emojiObserver)return;
  emojiObserver=new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(n=>{
   if(n.nodeType===Node.TEXT_NODE)parseEmoji(n);
   else if(n.nodeType===Node.ELEMENT_NODE&&!n.matches('img,svg,input,textarea,select,script,style'))parseTree(n);
  })));
  emojiObserver.observe(document.body,{childList:true,subtree:true});
 }
 function loadTwemoji(){
  if(window.twemoji){startSvg();return;}
  const urls=['https://cdn.jsdelivr.net/npm/@twemoji/api@14.0.2/dist/twemoji.min.js','https://unpkg.com/@twemoji/api@14.0.2/dist/twemoji.min.js','https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/twemoji.min.js'];
  let i=0;
  const next=()=>{if(window.twemoji){startSvg();return;}if(i>=urls.length)return;const s=document.createElement('script');s.async=true;s.src=urls[i++];s.onload=startSvg;s.onerror=next;document.head.appendChild(s);};
  next();
 }
 loadTwemoji();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startSvg,{once:true});else startSvg();

 /* Polished call screen, local demo mode, and controls for real calls. */
 const callCss=document.createElement('style');
 callCss.textContent='#call-screen{background:radial-gradient(ellipse at 50% 20%,rgba(108,92,231,.42),transparent 42%),linear-gradient(155deg,#111827,#080b12 72%);padding:calc(20px + env(safe-area-inset-top)) 18px calc(26px + env(safe-area-inset-bottom))}#call-screen .call-overlay{background:rgba(15,20,34,.5);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.12);border-radius:26px;padding:28px 30px 24px;min-width:min(86vw,340px);box-shadow:0 24px 70px #0007;margin:0 0 118px}#call-screen .call-avatar{width:112px;height:112px;border:3px solid #ffffff28;box-shadow:0 0 0 12px #ffffff09,0 0 45px #6c5ce755}#call-screen .call-btn-end{display:none}.pm-call-controls{position:absolute;z-index:6;left:14px;right:14px;bottom:calc(22px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:10px;padding:14px 8px;border:1px solid #ffffff20;border-radius:24px;background:#121826d9;backdrop-filter:blur(22px)}.pm-call-control{width:54px;height:56px;border-radius:17px;background:#ffffff16;color:white;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;font-size:10px;font-weight:700;border:1px solid #ffffff14}.pm-call-control svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.8}.pm-call-control.active{background:#6556d9;border-color:#9388ff}.pm-call-control.end{width:62px;height:62px;border-radius:50%;background:#ef4056;border:0}.pm-call-control.end svg{width:25px;height:25px}#pm-call-timer{font-size:12px;letter-spacing:.08em;color:#d4d8e6;margin-top:8px;font-variant-numeric:tabular-nums}#btn-call-demo{color:var(--accent)}@media(max-width:380px){.pm-call-controls{gap:6px;padding:10px 5px}.pm-call-control{width:48px;height:52px}.pm-call-control.end{width:56px;height:56px}}';
 document.head.appendChild(callCss);
 let clock=null,started=0,muted=false,speaker=true,camera=true;
 function controls(){
  const screen=$('#call-screen');if(!screen)return;
  let p=$('#pm-call-controls');if(p)return p;
  p=document.createElement('div');p.className='pm-call-controls';p.id='pm-call-controls';
  p.innerHTML='<button class="pm-call-control" id="pm-call-mute"><svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg><span>Микрофон</span></button><button class="pm-call-control active" id="pm-call-speaker"><svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9z"/><path d="M16 9a5 5 0 0 1 0 6M18.5 5.5a9 9 0 0 1 0 13"/></svg><span>Динамик</span></button><button class="pm-call-control" id="pm-call-camera"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/></svg><span>Камера</span></button><button class="pm-call-control end" id="pm-call-end"><svg viewBox="0 0 24 24"><path d="M4 14c4-4 12-4 16 0l-2 4-4-1-1-3h-2l-1 3-4 1z"/></svg></button>';
  screen.appendChild(p);
  $('#pm-call-end').onclick=()=>window.endCall&&window.endCall();
  $('#pm-call-mute').onclick=()=>{muted=!muted;(state.localStream?.getAudioTracks?.()||[]).forEach(t=>t.enabled=!muted);$('#pm-call-mute').classList.toggle('active',muted);$('#pm-call-mute span').textContent=muted?'Микрофон выкл.':'Микрофон';};
  $('#pm-call-speaker').onclick=()=>{speaker=!speaker;const v=$('#remote-video');if(v)v.volume=speaker?1:0;$('#pm-call-speaker').classList.toggle('active',speaker);$('#pm-call-speaker span').textContent=speaker?'Динамик':'Без звука';};
  $('#pm-call-camera').onclick=()=>{camera=!camera;(state.localStream?.getVideoTracks?.()||[]).forEach(t=>t.enabled=camera);$('#pm-call-camera').classList.toggle('active',!camera);$('#pm-call-camera span').textContent=camera?'Камера':'Камера выкл.';};
  return p;
 }
 function startClock(){
  clearInterval(clock);started=Date.now();
  let t=$('#pm-call-timer');if(!t){t=document.createElement('div');t.id='pm-call-timer';$('#call-status')?.parentNode?.appendChild(t);}
  const tick=()=>{const n=Math.floor((Date.now()-started)/1000);t.textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');};
  tick();clock=setInterval(tick,1000);
 }
 function resetControls(){muted=false;speaker=true;camera=true;$('#pm-call-mute')?.classList.remove('active');$('#pm-call-speaker')?.classList.add('active');$('#pm-call-camera')?.classList.remove('active');}
 const oldShow=window.showCallScreen;
 if(typeof oldShow==='function')window.showCallScreen=function(id){const r=oldShow.call(window,id);controls();resetControls();startClock();return r;};
 const oldEnd=window.endCall;
 if(typeof oldEnd==='function')window.endCall=function(...args){clearInterval(clock);clock=null;const r=oldEnd.apply(window,args);const t=$('#pm-call-timer');if(t)t.textContent='Звонок завершён';return r;};
 window.startDemoCall=function(){
  if(state.call)return toast('Сначала заверши текущий звонок.','error');
  state.call={__demo:true};state.localStream=null;state.remoteStream=null;state.callIsVideo=false;
  $('#call-screen')?.classList.add('active');$('#call-name').textContent='Демонстрационный звонок';$('#call-avatar').textContent='PM';$('#call-status').textContent='Тест интерфейса · без подключения к собеседнику';
  ['local-video','remote-video'].forEach(id=>{const v=$('#'+id);if(v){v.srcObject=null;v.style.display='none';}});
  controls();resetControls();startClock();toast('Демо-звонок запущен. Камера и микрофон не используются.','success');
 };
 const anchor=$('#btn-call-video');
 if(anchor&&!$('#btn-call-demo')){
  const b=document.createElement('button');b.type='button';b.className='icon-btn';b.id='btn-call-demo';b.title='Демонстрационный звонок';b.setAttribute('aria-label','Демонстрационный звонок');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5h16v11H8l-4 4z"/><path d="m10 8 5 3-5 3z"/></svg>';
  b.onclick=window.startDemoCall;anchor.after(b);
 }
})();

/* Reapply the selected theme after local profile restoration completes. */
(() => {
 const oldInit=window.initApp;
 if(typeof oldInit!=='function')return;
 window.initApp=async function(...args){
  const result=await oldInit.apply(window,args);
  const theme=state.profile&&state.profile.theme;
  if(theme&&window.applyTheme)window.applyTheme(theme);
  if(document.body&&theme)document.body.setAttribute('data-theme',theme);
  return result;
 };
})();


/* Pigeon Mail 1.14.7: visible Reverse Flash hand and refined call UI. */
(() => {
 'use strict';
 const style=document.createElement('style');
 style.textContent=`
 /* Reverse Flash: the hand is deliberately visible and jitters independently of OS motion preferences. */
 html[data-theme="reverse-flash"] #pigeon-speedster-fx .hand{
  display:block!important;visibility:visible!important;opacity:1!important;
  width:min(43vw,238px)!important;right:4%!important;bottom:10%!important;
  transform-origin:72% 78%!important;
  filter:drop-shadow(0 0 7px #ff173d) drop-shadow(0 0 20px #ff173d)!important;
  animation:pm-reverse-hand-vibrate .042s steps(2,end) infinite!important;
  will-change:transform;
 }
 html[data-theme="flash"] #pigeon-speedster-fx .hand{display:none!important}
 @keyframes pm-reverse-hand-vibrate{
  0%{transform:translate3d(0,0,0) rotate(-1.6deg)}
  12%{transform:translate3d(2px,-2px,0) rotate(1.7deg)}
  25%{transform:translate3d(-2px,1px,0) rotate(-2deg)}
  38%{transform:translate3d(1px,2px,0) rotate(1.4deg)}
  50%{transform:translate3d(-1px,-2px,0) rotate(-1.8deg)}
  63%{transform:translate3d(2px,1px,0) rotate(2deg)}
  76%{transform:translate3d(-2px,2px,0) rotate(-1.2deg)}
  88%{transform:translate3d(1px,-1px,0) rotate(1.8deg)}
  100%{transform:translate3d(0,0,0) rotate(-1.6deg)}
 }
 @media(prefers-reduced-motion:reduce){
  html[data-theme="reverse-flash"] #pigeon-speedster-fx .hand{animation:pm-reverse-hand-vibrate .042s steps(2,end) infinite!important}
 }
 /* A more cinematic incoming/outgoing call screen. */
 #call-screen{isolation:isolate;overflow:hidden}
 #call-screen::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse at 50% 34%,rgba(124,105,255,.2),transparent 42%),radial-gradient(ellipse at 50% 90%,rgba(0,210,255,.1),transparent 45%)}
 #call-screen .call-overlay{position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;text-align:center;width:min(88vw,370px);min-width:0;margin:0 0 122px;padding:34px 26px 26px;background:linear-gradient(155deg,rgba(32,39,65,.82),rgba(12,16,29,.84));border:1px solid rgba(255,255,255,.16);box-shadow:0 28px 90px #0009,inset 0 1px #ffffff18}
 #call-screen .call-avatar{position:relative;display:grid;place-items:center;width:120px;height:120px;border-radius:50%;font-size:38px;font-weight:800;letter-spacing:-.04em;background:linear-gradient(145deg,#8b7bff,#3c8cdb);border:3px solid #ffffff50;box-shadow:0 0 0 9px #8b7bff16,0 0 0 18px #8b7bff0c,0 0 55px #7564ff80;margin-bottom:24px;animation:pm-call-avatar-glow 2.8s ease-in-out infinite}
 #call-screen .call-avatar::after{content:"";position:absolute;inset:-12px;border:1px solid #a99eff70;border-radius:50%;animation:pm-call-ring 2.6s ease-out infinite}
 #call-screen #call-name{font-size:clamp(22px,6vw,29px)!important;line-height:1.15;letter-spacing:-.035em;margin-bottom:10px!important}
 #call-screen #call-status{max-width:260px;line-height:1.5;color:#c7cbe0!important;font-size:13px!important}
 .pm-call-visualizer{height:30px;display:flex;align-items:center;justify-content:center;gap:4px;margin-top:18px;opacity:.9}
 .pm-call-visualizer span{width:3px;height:7px;border-radius:5px;background:linear-gradient(#b3aaff,#5ad8ff);animation:pm-call-wave .72s ease-in-out infinite alternate}
 .pm-call-visualizer span:nth-child(2){animation-delay:.12s}.pm-call-visualizer span:nth-child(3){animation-delay:.24s}.pm-call-visualizer span:nth-child(4){animation-delay:.36s}.pm-call-visualizer span:nth-child(5){animation-delay:.48s}.pm-call-visualizer span:nth-child(6){animation-delay:.36s}.pm-call-visualizer span:nth-child(7){animation-delay:.24s}
 .pm-call-controls{z-index:7;gap:12px;padding:15px 12px;border-radius:28px;background:rgba(13,18,33,.88);border:1px solid #ffffff24;box-shadow:0 18px 55px #0008}
 .pm-call-control{width:58px;height:60px;border-radius:19px;background:linear-gradient(155deg,#ffffff20,#ffffff0b);border:1px solid #ffffff20;transition:transform .18s ease,background .18s ease,box-shadow .18s ease}
 .pm-call-control:active{transform:scale(.92)}
 .pm-call-control.active{background:linear-gradient(145deg,#7666f4,#5144b8);box-shadow:0 5px 22px #7666f455}
 .pm-call-control.end{width:66px;height:66px;background:linear-gradient(145deg,#ff6477,#df2447);box-shadow:0 7px 25px #ed315755}
 @keyframes pm-call-wave{from{height:5px;opacity:.5}to{height:26px;opacity:1}}
 @keyframes pm-call-avatar-glow{0%,100%{box-shadow:0 0 0 9px #8b7bff16,0 0 0 18px #8b7bff0c,0 0 38px #7564ff60}50%{box-shadow:0 0 0 12px #8b7bff20,0 0 0 24px #8b7bff10,0 0 62px #7564ff99}}
 @keyframes pm-call-ring{0%{transform:scale(.94);opacity:.7}100%{transform:scale(1.22);opacity:0}}
 @media(max-width:380px){#call-screen .call-overlay{padding:26px 18px 20px;margin-bottom:112px}#call-screen .call-avatar{width:100px;height:100px;margin-bottom:20px}.pm-call-controls{gap:7px}.pm-call-control{width:50px;height:54px}.pm-call-control.end{width:58px;height:58px}}
 `;
 document.head.appendChild(style);
 function visualizer(){
  const overlay=document.querySelector('#call-screen .call-overlay'),status=document.getElementById('call-status');
  if(!overlay||!status||overlay.querySelector('.pm-call-visualizer'))return;
  const bars=document.createElement('div');bars.className='pm-call-visualizer';bars.setAttribute('aria-hidden','true');
  bars.innerHTML='<span></span><span></span><span></span><span></span><span></span><span></span><span></span>';
  status.after(bars);
 }
 const oldShow=window.showCallScreen;
 if(typeof oldShow==='function')window.showCallScreen=function(...args){const result=oldShow.apply(this,args);visualizer();return result;};
 const oldDemo=window.startDemoCall;
 if(typeof oldDemo==='function')window.startDemoCall=function(...args){const result=oldDemo.apply(this,args);visualizer();return result;};
 document.addEventListener('click',ev=>{
  const theme=ev.target.closest('.theme-opt,.cf-theme-opt');
  if(theme&&theme.dataset.theme==='reverse-flash'){
   requestAnimationFrame(()=>{const fx=document.getElementById('pigeon-speedster-fx');if(fx){fx.style.display='block';const hand=fx.querySelector('.hand');if(hand){hand.style.display='block';hand.style.animation='pm-reverse-hand-vibrate .042s steps(2,end) infinite';}}});
  }
 },true);
})();


/* Pigeon Mail 1.14.8: realistic layered lightning with branching and irregular flashes. */
(() => {
 'use strict';
 const css=document.createElement('style');
 css.textContent=`
 #pigeon-speedster-fx .bolt{
  fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:none;stroke-dashoffset:0;
  mix-blend-mode:screen;opacity:0;filter:none;animation:pm-real-bolt-flash 2.65s steps(1,end) infinite;
 }
 #pigeon-speedster-fx .bolt.glow{stroke:var(--accent);stroke-width:27;opacity:0;filter:blur(8px)}
 #pigeon-speedster-fx .bolt.mid{stroke:var(--accent);stroke-width:8;opacity:0;filter:drop-shadow(0 0 7px var(--accent))}
 #pigeon-speedster-fx .bolt.core{stroke:#fff;stroke-width:2.5;opacity:0;filter:drop-shadow(0 0 4px #fff) drop-shadow(0 0 11px var(--accent))}
 #pigeon-speedster-fx .branch.glow{stroke-width:15;filter:blur(5px)}
 #pigeon-speedster-fx .branch.mid{stroke-width:4.5}
 #pigeon-speedster-fx .branch.core{stroke-width:1.6}
 #pigeon-speedster-fx .b2{animation-delay:.83s!important}
 #pigeon-speedster-fx .b3{animation-delay:1.57s!important}
 #pigeon-speedster-fx .b4{animation-delay:2.08s!important}
 #pigeon-speedster-fx .branch{animation-duration:2.65s!important}
 html[data-theme="reverse-flash"] #pigeon-speedster-fx .bolt.glow,
 html[data-theme="reverse-flash"] #pigeon-speedster-fx .bolt.mid{stroke:#ff173d}
 html[data-theme="flash"] #pigeon-speedster-fx .bolt.glow,
 html[data-theme="flash"] #pigeon-speedster-fx .bolt.mid{stroke:#ffe044}
 html[data-theme="flash"] #pigeon-speedster-fx .bolt.core{stroke:#fffbe2}
 html[data-theme="reverse-flash"] #pigeon-speedster-fx .bolt.core{stroke:#fff0f2}
 @keyframes pm-real-bolt-flash{
  0%,3%,5%,10%,11%,100%{opacity:0}
  1%,2%,6%,7%{opacity:1}
  4%,8%,9%{opacity:.22}
  12%,14%{opacity:.75}
  15%,16%{opacity:0}
 }
 `;
 document.head.appendChild(css);
 function rebuildLightning(){
  const fx=document.getElementById('pigeon-speedster-fx');
  const svg=fx&&fx.querySelector('svg:not(.hand)');
  if(!svg||svg.dataset.realLightning==='1')return;
  svg.dataset.realLightning='1';
  const sets=[
   {id:'b1',d:'M92 -28 L116 46 101 72 146 119 126 151 174 194 155 226 211 277 185 312 247 365 222 401 286 457 260 492 325 548 296 580 369 647 342 681 415 741 389 778 455 831 429 866 492 927 470 1035',
    branches:['M145 118 L207 104 223 73 255 61','M175 195 L119 213 95 251 63 267','M247 365 L308 340 333 304 369 293','M286 457 L226 474 204 515 169 535','M369 647 L430 621 453 581 490 565','M455 831 L520 804 544 766 581 747']},
   {id:'b2',d:'M733 -35 L702 39 727 69 675 126 699 158 641 219 663 252 604 314 631 347 566 414 592 448 530 511 555 546 489 613 515 648 450 716 476 750 407 820 435 855 366 927',
    branches:['M677 126 L621 105 595 72 563 56','M641 219 L700 207 732 173 766 163','M604 314 L548 287 518 252 485 235','M566 414 L626 397 657 363 692 349','M489 613 L431 590 402 557 368 540']},
   {id:'b3',d:'M1018 154 L951 202 969 231 902 278 921 309 850 358 871 389 798 443 821 476 747 532 770 564 696 622 719 654 644 713',
    branches:['M902 278 L852 255 824 222 793 207','M850 358 L900 341 931 307 962 295','M798 443 L749 415 720 380 688 365']},
   {id:'b4',d:'M-24 608 L44 570 30 542 99 503 82 474 153 431 136 401 208 359',
    branches:['M99 503 L151 520 181 552 214 566','M153 431 L104 405 78 372 48 356']}
  ];
  const layer=(d,cls,id)=>'<path class="bolt '+cls+' '+id+'" d="'+d+'"/>';
  let markup='';
  for(const set of sets){
   markup+=layer(set.d,'glow',set.id)+layer(set.d,'mid',set.id)+layer(set.d,'core',set.id);
   for(const branch of set.branches)markup+=layer(branch,'branch glow',set.id)+layer(branch,'branch mid',set.id)+layer(branch,'branch core',set.id);
  }
  svg.innerHTML=markup;
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',rebuildLightning,{once:true});
 else rebuildLightning();
 const observer=new MutationObserver(rebuildLightning);
 observer.observe(document.documentElement,{childList:true,subtree:true});
})();


/* Pigeon Mail AI Creator: AI-generated selectable themes and a dedicated Studio coding bot. */
(() => {
 'use strict';
 const $=(s,r=document)=>r.querySelector(s);
 const safe=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const AI_URL='https://cyberforce-ai.nikitasibis5.workers.dev/api/ai/chat';
 async function askCreatorAI(message,mode){
  const user=typeof getAuthUser==='function'?getAuthUser():null;
  if(!user)throw new Error('Сначала войди в Pigeon Mail.');
  const token=await user.getIdToken(true);
  const response=await fetch(AI_URL,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},cache:'no-store',body:JSON.stringify({message:String(message).slice(0,18000),messages:[],requestId:'creator_'+Date.now()+'_'+Math.random().toString(36).slice(2,9),mode:mode||'studio'})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.answer)throw new Error(data.details||data.error||'ИИ временно не отвечает.');
  return data.answer;
 }
 function notify(message,type){if(typeof toast==='function')toast(message,type||'info');else alert(message);}
 function addThemePicker(){
  const modal=$('#modal-themes'),grid=$('#modal-themes .theme-grid');
  if(!modal||!grid||$('#pm-ai-theme-maker'))return;
  const panel=document.createElement('div');panel.id='pm-ai-theme-maker';
  panel.style.cssText='margin-top:14px;padding:13px;border:1px solid var(--border);border-radius:14px;background:var(--surface2)';
  panel.innerHTML='<b>✨ Создать тему с ИИ</b><div style="font-size:12px;color:var(--text2);margin:5px 0 9px">Опиши стиль — например: «Космос, фиолетовые панели и звёздный фон».</div><input id="pm-ai-theme-prompt" maxlength="300" placeholder="Опиши свою тему…" style="width:100%;padding:11px;border-radius:10px;border:1px solid var(--border);background:var(--bg);color:var(--text)"><button id="pm-ai-theme-generate" class="btn-primary" style="width:100%;margin-top:8px">✨ Сгенерировать тему</button><div id="pm-ai-theme-status" style="font-size:12px;margin-top:8px;color:var(--text2)"></div><div id="pm-ai-theme-saved" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:9px"></div>';
  grid.parentNode.insertBefore(panel,grid.nextSibling);
  const render=()=>{
   const box=$('#pm-ai-theme-saved');if(!box)return;
   const list=Array.isArray(state.settings.aiThemes)?state.settings.aiThemes:[];
   box.innerHTML=list.map((t,i)=>'<button type="button" data-pm-theme="'+i+'" style="padding:10px;border:1px solid var(--border);border-radius:10px;background:linear-gradient(135deg,'+t.surface+','+t.primary+');color:white;text-align:left"><b>'+safe(t.name||'Моя тема')+'</b><small style="display:block">Выбрать тему</small></button>').join('');
   box.querySelectorAll('[data-pm-theme]').forEach(b=>b.onclick=()=>{
    const t=list[Number(b.dataset.pmTheme)];if(!t)return;
    state.settings.customTheme={bg:t.bg,surface:t.surface,surface2:t.surface2||t.surface,text:t.text,text2:t.text2,primary:t.primary,accent:t.accent||t.primary,wallpaper:''};
    saveSettings();applyTheme('custom');notify('Тема «'+t.name+'» применена','success');
   });
  };
  render();
  $('#pm-ai-theme-generate').onclick=async()=>{
   const prompt=$('#pm-ai-theme-prompt').value.trim();if(!prompt)return notify('Сначала опиши тему.','error');
   const btn=$('#pm-ai-theme-generate'),status=$('#pm-ai-theme-status');btn.disabled=true;btn.textContent='Создаю…';status.textContent='ИИ подбирает палитру и оформление.';
   try{
    const answer=await askCreatorAI('Создай уникальную цветовую тему для мессенджера Pigeon Mail по описанию: '+prompt+'. Верни ТОЛЬКО один JSON-объект без Markdown и пояснений с полями name (короткое русское название), bg, surface, surface2, text, text2, primary, accent. Все цвета строго в формате #RRGGBB. Сделай контрастный, читаемый интерфейс.','theme');
    const match=answer.match(/\{[\s\S]*\}/);if(!match)throw new Error('ИИ не вернул палитру. Попробуй описать тему иначе.');
    const theme=JSON.parse(match[0]);const keys=['bg','surface','surface2','text','text2','primary','accent'];
    if(!keys.every(k=>/^#[0-9a-f]{6}$/i.test(String(theme[k]||''))))throw new Error('ИИ вернул некорректные цвета. Попробуй ещё раз.');
    theme.name=String(theme.name||prompt).slice(0,40);
    state.settings.aiThemes=Array.isArray(state.settings.aiThemes)?state.settings.aiThemes:[];
    state.settings.aiThemes.unshift(theme);state.settings.aiThemes=state.settings.aiThemes.slice(0,20);
    state.settings.customTheme={bg:theme.bg,surface:theme.surface,surface2:theme.surface2,text:theme.text,text2:theme.text2,primary:theme.primary,accent:theme.accent,wallpaper:''};
    saveSettings();applyTheme('custom');render();status.textContent='Тема сохранена. Теперь её можно выбрать здесь в любое время.';
    notify('ИИ создал и сохранил тему «'+theme.name+'»','success');
   }catch(e){status.textContent=e.message||'Не удалось создать тему.';notify(status.textContent,'error');}
   finally{btn.disabled=false;btn.textContent='✨ Сгенерировать тему';}
  };
 }
 function addStudioBot(){
  const modal=$('#cf-studio-modal');if(!modal||$('#pm-studio-bot'))return;
  const panel=document.createElement('section');panel.id='pm-studio-bot';
  panel.style.cssText='border:1px solid var(--border);border-radius:14px;padding:10px;background:var(--surface2);display:flex;flex-direction:column;gap:7px;max-height:34vh;overflow:auto';
  panel.innerHTML='<div style="display:flex;align-items:center;gap:8px"><b>🤖 Pigeon Studio Bot</b><span class="cf-note">ИИ-разработчик приложений</span></div><div class="cf-note">Опиши приложение или попроси изменить текущий код. Бот подготовит HTML/CSS/JS и передаст его в редактор.</div><textarea id="pm-studio-bot-prompt" rows="2" placeholder="Например: сделай приложение заметок с поиском и сохранением…" style="width:100%;min-height:54px;resize:vertical;border:1px solid var(--border);border-radius:10px;padding:9px;background:var(--bg);color:var(--text)"></textarea><div style="display:flex;gap:7px"><button id="pm-studio-bot-send" class="primary" style="flex:1">Спросить ИИ</button><button id="pm-studio-bot-apply" style="flex:1" disabled>Вставить в редактор</button></div><div id="pm-studio-bot-status" class="cf-note" aria-live="polite"></div><pre id="pm-studio-bot-answer" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:110px;overflow:auto;margin:0;font:12px/1.45 system-ui"></pre>';
  const preview=$('#cf-studio-preview');if(preview)preview.before(panel);else modal.appendChild(panel);
  let latestCode='';
  $('#pm-studio-bot-send').onclick=async()=>{
   const prompt=$('#pm-studio-bot-prompt').value.trim();if(!prompt)return notify('Напиши, что нужно создать или исправить.','error');
   const send=$('#pm-studio-bot-send'),status=$('#pm-studio-bot-status'),answerBox=$('#pm-studio-bot-answer');
   send.disabled=true;send.textContent='ИИ работает…';status.textContent='Готовлю приложение. Это может занять некоторое время.';
   try{
    const current=$('#cf-studio-code')?.value||'';
    const title=$('#cf-studio-title')?.value||'Моё приложение';
    const request='Ты отдельный бот-разработчик Pigeon Mail Studio. Создавай полноценные мобильные мини-приложения одним самодостаточным HTML-файлом с CSS и JavaScript внутри. Учитывай экран телефона, доступность, обработку ошибок и сохранение данных через localStorage, если уместно. Если пользователь просит изменить существующий проект — сохрани уже работающие функции и внеси изменения. Верни краткое пояснение, затем полный код строго в одном HTML-блоке. Не используй внешние библиотеки без необходимости. Не заявляй, что код протестирован, если ты его не запускал.\\nНазвание: '+title+'\\nЗадача: '+prompt+'\\nТекущий код (если есть):\\n'+current.slice(0,16000);
    const answer=await askCreatorAI(request,'studio');answerBox.textContent=answer;
    const block=answer.match(/\x60\x60\x60(?:html)?\s*([\s\S]*?)\x60\x60\x60/i);
    const raw=block?block[1].trim():((answer.trim().startsWith('<!doctype')||answer.trim().startsWith('<html')||answer.trim().startsWith('<'))?answer.trim():'');
    latestCode=raw;
    $('#pm-studio-bot-apply').disabled=!latestCode;
    status.textContent=latestCode?'Код готов. Нажми «Вставить в редактор», чтобы загрузить его в Studio.':'Ответ готов, но полного HTML-кода в нём нет. Попроси бота выдать полный код.';
   }catch(e){status.textContent=e.message||'Не удалось связаться с ИИ.';}
   finally{send.disabled=false;send.textContent='Спросить ИИ';}
  };
  $('#pm-studio-bot-apply').onclick=()=>{
   if(!latestCode)return;
   const code=$('#cf-studio-code');if(!code)return;
   if(latestCode.length>500000)return notify('Код больше лимита Studio (500 КБ).','error');
   code.value=latestCode;
   const frame=$('#cf-studio-preview');if(frame){frame.setAttribute('sandbox','allow-scripts');frame.srcdoc=latestCode;}
   $('#pm-studio-bot-status').textContent='Код передан в редактор и загружен в изолированный предпросмотр. Проверь работу перед сохранением.';
   $('#cf-studio-title').value=$('#cf-studio-title').value.trim()||'Приложение от ИИ';
   $('#cf-studio-save')?.click();
  };
 }
 function boot(){addThemePicker();addStudioBot();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,900),{once:true});
 else setTimeout(boot,900);
 new MutationObserver(()=>{if($('#modal-themes')&&!$('#pm-ai-theme-maker'))addThemePicker();if($('#cf-studio-modal')&&!$('#pm-studio-bot'))addStudioBot();}).observe(document.documentElement,{childList:true,subtree:true});
})();
