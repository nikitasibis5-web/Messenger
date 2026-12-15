(() => {
'use strict';
const APK_VERSION=28,WEB_VERSION=10,APP_VERSION_NAME='1.14.2',APK_URL='https://raw.githubusercontent.com/nikitasibis5-web/Messenger/main/downloads/PigeonMail.apk?v=1.14.2',VERSION_URL='https://nikitasibis5-web.github.io/Messenger/version.json',KEY='cf_studio_apps_v1';
const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const themes=[['neon','Неон','#071323','#0d2038','#20d9ff'],['matrix','Матрица','#020b06','#07170c','#35e875'],['sakura','Сакура','#1b0c1a','#2a1429','#ff8ac6'],['dracula','Дракула','#171421','#242033','#bd93f9'],['coffee','Кофе','#17100b','#2b1d14','#d9a066'],['amoled','AMOLED','#000','#101014','#fff'],['mint','Мята','#071714','#102822','#61e6bd'],['crimson','Рубин','#17070d','#2a0d18','#ff4568'],['lavender','Лаванда','#171327','#27203f','#c6a8ff'],['arctic','Арктика','#07151d','#102a38','#70e1ff'],['terminal','Терминал','#030a0a','#0b1717','#39ffb6'],['royal','Королевская','#100a20','#20143a','#f0c66e'],['coral','Коралл','#1b100f','#30201e','#ff927e'],['steel','Сталь','#10151b','#1c2732','#9ac5e8'],['reverse-flash','Обратный Флэш','#160309','#310814','#ff173d'],['flash','Флэш','#160f02','#302006','#ffd21f']];
let themeCss='';themes.forEach(t=>{themeCss+='[data-theme="'+t[0]+'"]{--bg:'+t[2]+';--surface:'+t[3]+';--surface2:'+t[3]+';--text:#f2f5fb;--text2:#a4b2c2;--primary:'+t[4]+';--primary2:'+t[4]+';--accent:'+t[4]+';--border:'+t[4]+'44}\n';});
const style=document.createElement('style');style.textContent=themeCss+'\n.cf-studio-card{display:flex;align-items:center;gap:12px;padding:14px;margin:10px 8px;border:1px solid var(--border);border-radius:16px;background:var(--surface2);cursor:pointer}.cf-studio-card .cf-ico{width:44px;height:44px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(135deg,var(--primary),var(--accent));font-size:22px}.cf-studio-card b{display:block}.cf-studio-card small,.cf-note{color:var(--text2);font-size:12px}#cf-studio-modal{position:fixed;inset:0;z-index:1200;background:var(--bg);display:none;flex-direction:column;padding:calc(12px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom));gap:10px}#cf-studio-modal.open{display:flex}#cf-studio-modal input,#cf-studio-modal textarea{width:100%;border:1px solid var(--border);border-radius:11px;padding:11px;background:var(--surface2);color:var(--text);font:inherit}#cf-studio-modal textarea{min-height:180px;flex:1;resize:vertical;font-family:monospace;font-size:12px;line-height:1.45}#cf-studio-modal .cf-actions{display:flex;gap:8px;flex-wrap:wrap}#cf-studio-modal button{padding:10px 13px;border-radius:10px;background:var(--surface2);border:1px solid var(--border);font-weight:700}#cf-studio-modal button.primary{background:var(--primary);color:white}#cf-studio-modal iframe{width:100%;height:34vh;border:1px solid var(--border);border-radius:12px;background:white}#cf-update-banner{position:fixed;z-index:1100;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));display:none;padding:14px;border:1px solid var(--accent);border-radius:16px;background:var(--surface);box-shadow:0 12px 40px #0008}#cf-update-banner.open{display:block}#cf-update-banner .cf-actions{display:flex;gap:8px;margin-top:10px}#cf-update-banner button{padding:9px 12px;border-radius:10px;background:var(--primary);color:white;font-weight:700}#cf-update-banner button.secondary{background:var(--surface2);color:var(--text)}.cf-theme-opt{height:44px;border-radius:10px;border:2px solid transparent;display:flex;align-items:center;justify-content:center;color:white;font-size:11px;font-weight:800;cursor:pointer}';document.head.appendChild(style);
const speedsterFx=document.createElement('style');
speedsterFx.textContent=`
html[data-theme="reverse-flash"]{--bg:#100309;--surface:#210711;--surface2:#300b18;--text:#ffe9ed;--text2:#d49aa7;--primary:#f3133e;--primary2:#ff3157;--accent:#ff173d;--border:rgba(255,23,61,.38)}
html[data-theme="flash"]{--bg:#100d03;--surface:#211906;--surface2:#302407;--text:#fff8df;--text2:#d7c58c;--primary:#f3bd12;--primary2:#ffe04b;--accent:#ffd21f;--border:rgba(255,210,31,.38)}
html[data-theme="reverse-flash"]::before,html[data-theme="flash"]::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:0;opacity:.34;background:repeating-linear-gradient(118deg,transparent 0 16%,var(--accent) 16.15% 16.35%,transparent 16.7% 29%);background-size:230% 230%;animation:pigeon-lightning 2.4s linear infinite}
html[data-theme="reverse-flash"]::after{content:"✊";position:fixed;right:18px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:2;pointer-events:none;font-size:38px;filter:drop-shadow(0 0 9px #ff173d);animation:pigeon-vibrating-hand .11s steps(2,end) infinite}
html[data-theme="flash"]::after{content:"⚡";position:fixed;right:18px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:2;pointer-events:none;font-size:40px;color:#ffd21f;filter:drop-shadow(0 0 12px #ffd21f);animation:pigeon-flash-bolt .65s ease-in-out infinite alternate}
html[data-theme="reverse-flash"] #messages,html[data-theme="flash"] #messages{background-image:radial-gradient(ellipse at 85% 15%,color-mix(in srgb,var(--accent) 16%,transparent),transparent 48%)}
@keyframes pigeon-vibrating-hand{0%{transform:translate(0,0) rotate(-13deg) scale(1)}25%{transform:translate(2px,-1px) rotate(12deg) scale(1.05)}50%{transform:translate(-2px,1px) rotate(-10deg) scale(.98)}75%{transform:translate(1px,2px) rotate(14deg) scale(1.04)}100%{transform:translate(-1px,-1px) rotate(-12deg) scale(1)}}
@keyframes pigeon-lightning{0%{background-position:0 0;opacity:.12}45%{opacity:.42}50%{opacity:.7}100%{background-position:100% 100%;opacity:.18}}
@keyframes pigeon-flash-bolt{from{transform:scale(.88) rotate(-9deg);opacity:.65}to{transform:scale(1.14) rotate(9deg);opacity:1}}
@media(prefers-reduced-motion:reduce){html[data-theme="reverse-flash"]::before,html[data-theme="reverse-flash"]::after,html[data-theme="flash"]::before,html[data-theme="flash"]::after{animation:none}}
`;
document.head.appendChild(speedsterFx);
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
const v=await r.json();let installed=APP_VERSION_NAME;
try{const info=await window.CyberForceNative.getAppInfo?.();if(info&&info.version)installed=info.version;}catch(e){}
const latest=String(v.versionName||APP_VERSION_NAME);
const banner=$('#cf-update-banner');
if(compareAppVersions(latest,installed)>0)banner?.classList.add('open');else banner?.classList.remove('open');
}catch(e){console.warn('CyberForce update check skipped:',e);}}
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


/* Render Unicode emoji as Twemoji SVG assets throughout dynamic app content. */
(function(){
 const base='https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/';
 const css=document.createElement('style');css.textContent='.emoji{width:1.15em;height:1.15em;display:inline-block;vertical-align:-.18em;object-fit:contain}';document.head.appendChild(css);
 function parse(root){
  if(!window.twemoji||!root)return;
  if(root.nodeType===Node.TEXT_NODE){const p=root.parentElement;if(!p||p.closest('input,textarea,select,option,script,style,svg,[contenteditable="true"]'))return;return parseText(root);}
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];let n;
  while((n=walker.nextNode())){const p=n.parentElement;if(p&&!p.closest('input,textarea,select,option,script,style,svg,[contenteditable="true"]')&&/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(n.nodeValue))nodes.push(n);}
  nodes.forEach(parseText);
 }
 function parseText(node){const html=window.twemoji.parse(node.nodeValue,{folder:'svg',ext:'.svg',base});if(html===node.nodeValue)return;const t=document.createElement('template');t.innerHTML=html;node.replaceWith(t.content);}
 function start(){parse(document.body);const mo=new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType===Node.TEXT_NODE)parse(n);else if(n.nodeType===Node.ELEMENT_NODE&&!n.matches('img,svg,input,textarea,select,script,style'))parse(n);})));mo.observe(document.body,{childList:true,subtree:true});}
 if(window.twemoji){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();}
 else window.addEventListener('load',start,{once:true});
})();
