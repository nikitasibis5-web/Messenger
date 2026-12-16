(() => {
  "use strict";

  const EXE_URL = "https://github.com/nikitasibis5-web/Messenger/releases/latest/download/Pigeon-Mail-Setup.exe";
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile|IEMobile|Windows Phone/i;
  const wideScreen = window.matchMedia("(min-width: 900px)");
  const root = document.documentElement;

  const desktopCss = `
html.pm-desktop,html.pm-desktop body{width:100%;height:100%;min-width:900px;overflow:hidden}
html.pm-desktop body{display:block}
html.pm-desktop #app-screen.active{display:grid;grid-template-columns:minmax(330px,390px) minmax(0,1fr);grid-template-rows:66px 58px minmax(0,1fr);gap:0;width:100%;max-width:1920px;height:100dvh;min-height:0;margin:0 auto;border:0;overflow:hidden}
html.pm-desktop #app-screen>.header{grid-column:1/-1;grid-row:1;min-width:0;padding:10px 24px;border-bottom:1px solid var(--border)}
html.pm-desktop #app-screen>.header h2{font-size:1.35rem}
html.pm-desktop #app-screen>.header .header-actions{gap:10px}
html.pm-desktop #app-screen>#net-banner{position:fixed;top:66px;left:0;right:0;z-index:90;box-shadow:0 6px 20px #0003}
html.pm-desktop #app-screen>.tabs{grid-column:1;grid-row:2;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:center;justify-content:stretch;gap:4px;padding:7px 8px;background:var(--surface);border-right:1px solid var(--border);border-bottom:1px solid var(--border);overflow:hidden}
html.pm-desktop #app-screen>.tabs .tab{min-width:0;flex:initial;justify-content:center;gap:5px;padding:10px 5px;border:0;border-radius:10px;font-size:.76rem;white-space:nowrap}
html.pm-desktop #app-screen>.tabs .tab svg{width:17px;height:17px}
html.pm-desktop #app-screen>.tabs .tab.active{background:var(--surface2);color:var(--primary2)}
html.pm-desktop #app-screen>.tabs .tab-ink{display:none}
html.pm-desktop #app-screen>.tab-content.active{grid-column:1;grid-row:3;display:flex;width:auto;max-width:none;min-width:0;min-height:0;margin:0;padding:0 0 12px;overflow-y:auto;border-right:1px solid var(--border);animation:fadeIn .18s ease}
html.pm-desktop #app-screen>.tab-content .search-row{padding:14px 14px 6px}
html.pm-desktop #app-screen>.tab-content .filters{padding:8px 14px;flex-wrap:wrap;overflow:visible}
html.pm-desktop #app-screen>.tab-content .chat-list{padding:10px;gap:7px}
html.pm-desktop #app-screen>.tab-content .chat-item{padding:11px 12px}
html.pm-desktop #app-screen>#chat-window{position:relative;inset:auto;grid-column:2;grid-row:2/4;width:auto;height:auto;min-width:0;min-height:0;z-index:2;border:0;border-left:1px solid var(--border);background:var(--bg);animation:none}
html.pm-desktop #app-screen>#chat-window.active{display:flex;animation:fadeIn .2s ease}
html.pm-desktop #app-screen>#chat-window.closing{animation:fadeOut .18s ease forwards}
html.pm-desktop #app-screen>#chat-window .chat-header{padding:14px 22px;gap:10px}
html.pm-desktop #app-screen>#chat-window .messages{padding:24px clamp(24px,4vw,82px)}
html.pm-desktop #app-screen>#chat-window .msg-col{max-width:min(72%,760px)}
html.pm-desktop #app-screen>#chat-window .input-area{padding:12px 22px 18px}
html.pm-desktop #app-screen>#pm-desktop-welcome{grid-column:2;grid-row:2/4;display:flex;min-width:0;min-height:0;align-items:center;justify-content:center;flex-direction:column;gap:14px;padding:36px;text-align:center;background:radial-gradient(ellipse at 50% 35%,rgba(108,92,231,.12),transparent 58%),var(--bg);border-left:1px solid var(--border)}
html.pm-desktop #app-screen.pm-chat-open>#pm-desktop-welcome{display:none}
html.pm-desktop #pm-desktop-welcome img{width:84px;height:84px;border-radius:24px;box-shadow:0 12px 42px #0005}
html.pm-desktop #pm-desktop-welcome h2{font-size:1.55rem;font-weight:800;letter-spacing:-.03em}
html.pm-desktop #pm-desktop-welcome p{max-width:390px;color:var(--text2);line-height:1.6}
html.pm-desktop #pm-desktop-welcome .pm-welcome-caption{margin-top:5px;padding:9px 14px;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text2);font-size:.78rem}
html.pm-desktop #cf-apk-download-row{border:1px solid var(--border)}
html.pm-desktop #cf-apk-download-row .avatar{background:linear-gradient(135deg,var(--primary),var(--accent))!important}
html.pm-desktop #chat-window .msg-input{max-height:180px}
@media(max-width:1100px){
 html.pm-desktop #app-screen.active{grid-template-columns:minmax(300px,340px) minmax(0,1fr)}
 html.pm-desktop #app-screen>.tabs .tab{font-size:.7rem;gap:3px}
}
`;

  const style = document.createElement("style");
  style.id = "pm-desktop-style";
  style.textContent = desktopCss;
  document.head.appendChild(style);

  let appScreen = null;
  let chatWindow = null;
  let welcome = null;
  let chatObserver = null;

  function isDesktop() {
    return wideScreen.matches && !mobileUA.test(navigator.userAgent) &&
      !(window.CyberForceNative && window.CyberForceNative.isNative);
  }

  function buildDesktopPanel() {
    appScreen = document.getElementById("app-screen");
    chatWindow = document.getElementById("chat-window");
    if (!appScreen || !chatWindow) return false;

    if (chatWindow.parentElement !== appScreen) appScreen.appendChild(chatWindow);

    welcome = document.getElementById("pm-desktop-welcome");
    if (!welcome) {
      welcome = document.createElement("aside");
      welcome.id = "pm-desktop-welcome";
      welcome.setAttribute("aria-label", "Pigeon Mail");
      welcome.innerHTML = '<img src="./icon.jpg" alt="Pigeon Mail"><h2>Pigeon Mail</h2><p>Выберите чат слева, чтобы продолжить переписку. Здесь будут сообщения, звонки и ваши вложения.</p><span class="pm-welcome-caption">Ваш мессенджер на большом экране</span>';
      appScreen.appendChild(welcome);
    }

    if (!chatObserver) {
      chatObserver = new MutationObserver(syncChatState);
      chatObserver.observe(chatWindow, { attributes: true, attributeFilter: ["class"] });
    }
    syncChatState();
    return true;
  }

  function syncChatState() {
    if (!appScreen || !chatWindow) return;
    appScreen.classList.toggle("pm-chat-open", chatWindow.classList.contains("active") && !chatWindow.classList.contains("closing"));
  }

  function updateDownloadRow() {
    const row = document.getElementById("cf-apk-download-row");
    if (!row) return;
    row.innerHTML = '<div class="avatar" aria-hidden="true">🖥️</div><div class="chat-info"><div class="chat-name">Скачать Pigeon Mail для Windows</div><div class="chat-preview">Установщик Windows · файл EXE</div></div><span class="mini-btn">Скачать ↓</span>';
    row.setAttribute("role", "button");
    row.setAttribute("tabindex", "0");
    row.setAttribute("aria-label", "Скачать Pigeon Mail для Windows");
    row.onclick = downloadWindows;
    row.onkeydown = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        downloadWindows();
      }
    };
  }

  function downloadWindows() {
    const opened = window.open(EXE_URL, "_blank", "noopener,noreferrer");
    if (!opened) window.location.href = EXE_URL;
  }

  function enableDesktop() {
    if (!buildDesktopPanel()) return;
    root.classList.add("pm-desktop");
    updateDownloadRow();
  }

  function disableDesktop() {
    root.classList.remove("pm-desktop");
    if (appScreen && chatWindow && chatWindow.parentElement === appScreen) {
      document.body.appendChild(chatWindow);
    }
    if (welcome) welcome.remove();
    if (appScreen) appScreen.classList.remove("pm-chat-open");
    appScreen = chatWindow = welcome = null;
    if (chatObserver) {
      chatObserver.disconnect();
      chatObserver = null;
    }
  }

  function refreshMode() {
    if (isDesktop()) enableDesktop();
    else disableDesktop();
  }

  refreshMode();
  if (typeof wideScreen.addEventListener === "function") wideScreen.addEventListener("change", refreshMode);
  else if (typeof wideScreen.addListener === "function") wideScreen.addListener(refreshMode);
  window.addEventListener("resize", refreshMode, { passive: true });

  window.downloadPigeonWindows = downloadWindows;
})();
