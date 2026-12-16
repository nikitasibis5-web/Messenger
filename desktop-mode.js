(() => {
  "use strict";

  const EXE_URL = "https://github.com/nikitasibis5-web/Messenger/releases/latest/download/Pigeon-Mail-Setup.exe";
  const GUIDE_URL = "./download.html";
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile|IEMobile|Windows Phone/i;
  const wideScreen = window.matchMedia("(min-width: 900px)");
  const root = document.documentElement;
  const isElectron = !!window.PigeonDesktop || /Electron\//i.test(navigator.userAgent);

  const desktopCss = `
html.pm-desktop,html.pm-desktop body{width:100%;height:100%;min-width:900px;overflow:hidden;background:var(--bg)!important;color:var(--text)}
html.pm-desktop body{display:block}
html.pm-desktop #app-screen.active{display:grid;grid-template-columns:minmax(340px,clamp(340px,28vw,440px)) minmax(0,1fr);grid-template-rows:72px 62px minmax(0,1fr);gap:0;width:100%;max-width:2048px;height:100dvh;min-height:0;margin:0 auto;border:0;overflow:hidden;background:var(--bg)!important;color:var(--text)}
html.pm-desktop #app-screen>.header{grid-column:1/-1;grid-row:1;position:relative;min-width:0;padding:10px 26px;border-bottom:1px solid var(--border);background:linear-gradient(110deg,var(--surface),color-mix(in srgb,var(--surface) 88%,var(--primary) 12%))!important;box-shadow:0 6px 24px #00000012}
html.pm-desktop #app-screen>.header h2{display:flex;align-items:center;gap:12px;letter-spacing:-.04em}
html.pm-desktop #app-screen>.header h2:after{content:"РАБОЧЕЕ ПРОСТРАНСТВО";font-size:9px;font-weight:800;letter-spacing:.13em;color:var(--text2);padding:5px 8px;border:1px solid var(--border);border-radius:999px}
html.pm-desktop #app-screen>.header .icon-btn{width:42px;height:42px;border-radius:13px;border:1px solid var(--border);background:var(--surface2);transition:transform .16s ease,border-color .16s ease}
html.pm-desktop #app-screen>.header .icon-btn:hover{transform:translateY(-2px);border-color:var(--primary)}
html.pm-desktop #app-screen>.header h2{font-size:1.35rem}
html.pm-desktop #phonebook-import-btn,html.pm-desktop #phonebook-vcf{display:none!important}
html.pm-desktop #app-screen>.header .header-actions{gap:10px}
html.pm-desktop #app-screen>#net-banner{position:fixed;top:66px;left:0;right:0;z-index:90;box-shadow:0 6px 20px #0003}
html.pm-desktop #app-screen>.tabs{grid-column:1;grid-row:2;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:center;justify-content:stretch;gap:6px;padding:9px 12px;background:var(--surface)!important;border-right:1px solid var(--border);border-bottom:1px solid var(--border);overflow:hidden}
html.pm-desktop #app-screen>.tabs .tab{height:44px;border-radius:12px;background:transparent;transition:background .16s ease,color .16s ease,transform .16s ease}
html.pm-desktop #app-screen>.tabs .tab:hover{background:var(--surface2);transform:translateY(-1px)}
html.pm-desktop #app-screen>.tabs .tab.active{background:color-mix(in srgb,var(--primary) 14%,var(--surface2));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--primary) 28%,transparent)}
html.pm-desktop #app-screen>.tabs .tab{min-width:0;flex:initial;justify-content:center;gap:5px;padding:10px 5px;border:0;border-radius:10px;font-size:.76rem;white-space:nowrap}
html.pm-desktop #app-screen>.tabs .tab svg{width:17px;height:17px}
html.pm-desktop #app-screen>.tabs .tab.active{background:var(--surface2);color:var(--primary2)}
html.pm-desktop #app-screen>.tabs .tab-ink{display:none}
html.pm-desktop #app-screen>.tab-content.active{grid-column:1;grid-row:3;display:flex;width:auto;max-width:none;min-width:0;min-height:0;margin:0;padding:0 0 12px;overflow-y:auto;border-right:1px solid var(--border);background:var(--bg)!important;animation:fadeIn .18s ease}
html.pm-desktop #app-screen>.tab-content .search-row{padding:14px 14px 6px}
html.pm-desktop #app-screen>.tab-content .filters{padding:8px 14px;flex-wrap:wrap;overflow:visible}
html.pm-desktop #app-screen>.tab-content .chat-list{padding:10px;gap:7px;background:transparent}
html.pm-desktop #app-screen>.tab-content .chat-item{padding:11px 12px}
html.pm-desktop #app-screen>#chat-window{position:relative;inset:auto;grid-column:2;grid-row:2/4;width:auto;height:auto;min-width:0;min-height:0;z-index:2;border:0;border-left:1px solid var(--border);background:var(--bg)!important;animation:none}
html.pm-desktop #app-screen>#chat-window.active{display:flex;animation:fadeIn .2s ease}
html.pm-desktop #app-screen>#chat-window.closing{animation:fadeOut .18s ease forwards}
html.pm-desktop #app-screen>#chat-window .chat-header{padding:14px 22px;gap:10px;background:var(--surface)!important}
html.pm-desktop #app-screen>#chat-window .messages{padding:24px clamp(24px,4vw,82px);background-color:var(--bg)!important}
html.pm-desktop #app-screen>#chat-window .msg-col{max-width:min(72%,760px)}
html.pm-desktop #app-screen>#chat-window .input-area{padding:12px 22px 18px;background:var(--surface)!important}
html.pm-desktop #app-screen>#pm-desktop-welcome{grid-column:2;grid-row:2/4;display:flex;min-width:0;min-height:0;align-items:center;justify-content:center;flex-direction:column;gap:14px;padding:36px;text-align:center;background:radial-gradient(ellipse at 50% 35%,color-mix(in srgb,var(--primary) 12%,transparent),transparent 58%),var(--bg)!important;border-left:1px solid var(--border)}
html.pm-desktop #app-screen.pm-chat-open>#pm-desktop-welcome{display:none}
html.pm-desktop #pm-desktop-welcome img{width:84px;height:84px;border-radius:24px;box-shadow:0 12px 42px #0005}
html.pm-desktop #pm-desktop-welcome h2{font-size:1.55rem;font-weight:800;letter-spacing:-.03em}
html.pm-desktop #pm-desktop-welcome p{max-width:390px;color:var(--text2);line-height:1.6}
html.pm-desktop #pm-desktop-welcome .pm-welcome-caption{margin-top:5px;padding:9px 14px;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text2);font-size:.78rem}
html.pm-desktop #cf-apk-download-row{border:1px solid var(--border)}
html.pm-desktop #cf-apk-download-row .avatar{background:linear-gradient(135deg,var(--primary),var(--accent))!important}
html.pm-desktop #pm-desktop-guide-row{margin:8px;border:1px solid var(--border);background:var(--surface)!important}
html.pm-desktop #pm-desktop-guide-row .avatar{background:var(--surface2)!important}
html.pm-desktop #chat-window .msg-input{max-height:180px}
html.pm-desktop #pm-desktop-update{position:fixed;z-index:1500;top:16px;right:20px;display:none;align-items:center;gap:12px;max-width:min(520px,calc(100vw - 40px));padding:12px 14px;border:1px solid var(--accent);border-radius:14px;background:var(--surface);color:var(--text);box-shadow:0 14px 44px #0006;backdrop-filter:blur(18px)}
html.pm-desktop #pm-desktop-update.open{display:flex}
html.pm-desktop #pm-desktop-update .pm-update-copy{min-width:150px;flex:1;font-size:13px;line-height:1.35}
html.pm-desktop #pm-desktop-update .pm-update-copy small{display:block;margin-top:3px;color:var(--text2)}
html.pm-desktop #pm-desktop-update button{padding:10px 14px;border:0;border-radius:10px;background:var(--primary);color:white;font-weight:800;white-space:nowrap}
html.pm-desktop #pm-desktop-update button:disabled{opacity:.65;cursor:progress}
html.pm-desktop #app-screen,html.pm-desktop #app-screen>.tab-content,html.pm-desktop #app-screen>#chat-window,html.pm-desktop #app-screen>#pm-desktop-welcome{background-color:var(--bg)!important;color:var(--text)}
html.pm-desktop .header,html.pm-desktop .tabs,html.pm-desktop .chat-header,html.pm-desktop .input-area,html.pm-desktop .setting-row,html.pm-desktop .modal-box,html.pm-desktop .sheet-content{background-color:var(--surface)!important;color:var(--text)}
html.pm-desktop .chat-item,html.pm-desktop .search-box,html.pm-desktop .filter-chip,html.pm-desktop .icon-btn,html.pm-desktop .msg-input,html.pm-desktop .setting-row input{color:var(--text)}
html.pm-desktop .modal,html.pm-desktop .bottom-sheet{background:rgba(0,0,0,.68)}
html.pm-desktop .modal-box,html.pm-desktop .sheet-content{border-color:var(--border)}
@media(max-width:1100px){
 html.pm-desktop #app-screen.active{grid-template-columns:minmax(310px,35vw) minmax(0,1fr)}
 html.pm-desktop #app-screen>.tabs .tab{font-size:.7rem;gap:3px}
}
html.pm-desktop #app-screen>.tab-content .search-row{padding:16px 16px 8px}
html.pm-desktop #app-screen>.tab-content .search-box{min-height:44px;border-radius:13px;border:1px solid var(--border);background:var(--surface)!important;transition:border-color .15s ease,box-shadow .15s ease}
html.pm-desktop #app-screen>.tab-content .search-box:focus-within{border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--primary) 14%,transparent)}
html.pm-desktop #app-screen>.tab-content .filters{padding:9px 16px;gap:7px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin}
html.pm-desktop #app-screen>.tab-content .filter-chip{padding:7px 11px;border:1px solid var(--border);border-radius:999px;white-space:nowrap;transition:background .15s ease,border-color .15s ease}
html.pm-desktop #app-screen>.tab-content .filter-chip.active{border-color:color-mix(in srgb,var(--primary) 48%,var(--border));background:color-mix(in srgb,var(--primary) 16%,var(--surface));color:var(--primary2)}
html.pm-desktop #app-screen>.tab-content .chat-list{padding:8px 12px 18px;gap:6px}
html.pm-desktop #app-screen>.tab-content .chat-item{min-height:72px;border:1px solid transparent;border-radius:14px;transition:background .16s ease,border-color .16s ease,transform .16s ease}
html.pm-desktop #app-screen>.tab-content .chat-item:hover{background:var(--surface)!important;border-color:var(--border);transform:translateX(2px)}
html.pm-desktop #app-screen>.tab-content .chat-item:focus-visible,html.pm-desktop #app-screen>.tabs .tab:focus-visible{outline:2px solid var(--primary);outline-offset:2px}
html.pm-desktop #app-screen>.tab-content .chat-name{font-size:.92rem}
html.pm-desktop #app-screen>.tab-content .chat-preview{font-size:.78rem}
html.pm-desktop #app-screen>#chat-window .chat-header{min-height:70px;padding:12px 26px;border-bottom:1px solid var(--border)}
html.pm-desktop #app-screen>#chat-window .chat-header>.icon-btn:first-child{display:none}
html.pm-desktop #app-screen>#chat-window .chat-header-info{cursor:pointer}
html.pm-desktop #app-screen>#chat-window .chat-header-name{font-size:1rem;font-weight:800}
html.pm-desktop #app-screen>#chat-window .messages{padding:26px clamp(28px,5vw,110px);scrollbar-width:thin}
html.pm-desktop #app-screen>#chat-window .input-area{padding:14px clamp(22px,3vw,54px) 20px;border-top:1px solid var(--border)}
html.pm-desktop #app-screen>#chat-window .msg-input{min-height:44px;border-radius:14px}
html.pm-desktop #pm-desktop-welcome .pm-welcome-shortcuts{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:8px;color:var(--text2);font-size:.76rem}
html.pm-desktop #pm-desktop-welcome .pm-welcome-shortcuts span{display:flex;align-items:center;gap:5px;padding:7px 10px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}
html.pm-desktop #pm-desktop-welcome kbd{padding:2px 6px;border:1px solid var(--border);border-radius:5px;background:var(--surface2);font-family:inherit;font-size:11px;line-height:1.3;font-weight:600;color:var(--text)}
html.pm-desktop #app-screen>.tab-content,html.pm-desktop #app-screen>#chat-window,html.pm-desktop #app-screen>.tabs{scrollbar-color:var(--border) transparent;scrollbar-width:thin}
html.pm-desktop #app-screen ::-webkit-scrollbar{width:8px;height:8px}
html.pm-desktop #app-screen ::-webkit-scrollbar-thumb{border-radius:999px;background:color-mix(in srgb,var(--text2) 28%,transparent)}
html.pm-desktop #app-screen ::-webkit-scrollbar-thumb:hover{background:color-mix(in srgb,var(--text2) 48%,transparent)}

`;

  const style = document.createElement("style");
  style.id = "pm-desktop-style";
  style.textContent = desktopCss;
  document.head.appendChild(style);

  let appScreen = null;
  let chatWindow = null;
  let welcome = null;
  let chatObserver = null;
  let wallpaperObserver = null;
  let updateBanner = null;
  let updateButton = null;
  let updateText = null;
  let updateDownloaded = false;

  function isDesktop() {
    return !mobileUA.test(navigator.userAgent) &&
      (isElectron || wideScreen.matches) &&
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
      welcome.innerHTML = '<img src="./icon.jpg" alt="Pigeon Mail"><h2>Pigeon Mail</h2><p>Выберите чат слева, чтобы продолжить переписку. Здесь будут сообщения, звонки и ваши вложения.</p><span class="pm-welcome-caption">Ваш мессенджер на большом экране</span><div class="pm-welcome-shortcuts"><span><kbd>Ctrl</kbd> + <kbd>K</kbd> Поиск чатов</span><span><kbd>Esc</kbd> Закрыть чат</span></div>';
      appScreen.appendChild(welcome);
    }

    if (!chatObserver) {
      chatObserver = new MutationObserver(syncChatState);
      chatObserver.observe(chatWindow, { attributes: true, attributeFilter: ["class"] });
    }
    const messages = document.getElementById("messages");
    if (messages && !wallpaperObserver) {
      wallpaperObserver = new MutationObserver(syncDesktopWallpaper);
      wallpaperObserver.observe(messages, { attributes: true, attributeFilter: ["style"] });
    }
    syncDesktopWallpaper();
    syncChatState();
    return true;
  }

  function syncDesktopWallpaper() {
    const messages = document.getElementById("messages");
    if (!messages) return;
    const image = getComputedStyle(messages).backgroundImage;
    const targets = [appScreen, chatWindow, welcome];
    targets.forEach(target => {
      if (!target) return;
      if (image && image !== "none") {
        target.style.backgroundImage = image;
        target.style.backgroundRepeat = "no-repeat";
        target.style.backgroundPosition = "center";
        target.style.backgroundSize = "cover";
      } else {
        target.style.backgroundImage = "";
        target.style.backgroundRepeat = "";
        target.style.backgroundPosition = "";
        target.style.backgroundSize = "";
      }
    });
  }

  function syncChatState() {
    if (!appScreen || !chatWindow) return;
    appScreen.classList.toggle("pm-chat-open", chatWindow.classList.contains("active") && !chatWindow.classList.contains("closing"));
  }

  function openGuide() {
    const opened = window.open(GUIDE_URL, "_blank", "noopener,noreferrer");
    if (!opened) window.location.href = GUIDE_URL;
  }

  function downloadWindows() {
    window.open(EXE_URL, "_blank", "noopener,noreferrer");
  }

  function updateDownloadRow() {
    const row = document.getElementById("cf-apk-download-row");
    if (isElectron) {
      if (row) row.remove();
      const guide = document.getElementById("pm-desktop-guide-row");
      if (guide) guide.remove();
      ["#cyberforce-apk-download", "#btn-install-app", '[onclick="downloadApk()"]', '[onclick="downloadApp()"]'].forEach(selector => {
        document.querySelectorAll(selector).forEach(element => element.remove());
      });
      return;
    }
    if (row) {
      row.innerHTML = '<div class="avatar" aria-hidden="true">🖥️</div><div class="chat-info"><div class="chat-name">Скачать Pigeon Mail для Windows</div><div class="chat-preview">Установщик Windows · файл EXE</div></div><span class="mini-btn">Скачать ↓</span>';
      row.setAttribute("role", "button");
      row.setAttribute("tabindex", "0");
      row.setAttribute("aria-label", "Скачать Pigeon Mail для Windows");
      row.onclick = downloadWindows;
      row.onkeydown = event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          downloadWindows();
        }
      };
    }

    const section = row && row.parentElement;
    if (section && !document.getElementById("pm-desktop-guide-row")) {
      const guide = document.createElement("div");
      guide.className = "chat-item";
      guide.id = "pm-desktop-guide-row";
      guide.innerHTML = '<div class="avatar" aria-hidden="true">📖</div><div class="chat-info"><div class="chat-name">Как скачать и установить на ПК</div><div class="chat-preview">Пошаговая инструкция для Windows</div></div><span class="mini-btn">Открыть →</span>';
      guide.onclick = openGuide;
      section.insertBefore(guide, row.nextSibling);
    }
  }

  function showUpdateBanner() {
    if (!updateBanner) {
      updateBanner = document.createElement("div");
      updateBanner.id = "pm-desktop-update";
      updateBanner.innerHTML = '<div class="pm-update-copy"><b id="pm-update-title">Доступно обновление Pigeon Mail</b><small id="pm-update-subtitle">Новая версия готова к установке</small></div><button id="pm-update-action" type="button">Обновить</button>';
      document.body.appendChild(updateBanner);
      updateButton = updateBanner.querySelector("#pm-update-action");
      updateText = updateBanner.querySelector("#pm-update-subtitle");
      updateButton.addEventListener("click", handleUpdateClick);
    }
    updateBanner.classList.add("open");
  }

  async function handleUpdateClick() {
    if (!window.PigeonDesktop || !updateButton) return;
    if (updateDownloaded) {
      updateButton.disabled = true;
      updateButton.textContent = "Перезапуск…";
    } else {
      updateButton.disabled = true;
      updateButton.textContent = "Скачивание…";
      if (updateText) updateText.textContent = "Загружаем обновление безопасным каналом.";
    }
    const result = await window.PigeonDesktop.installUpdate();
    if (result && result.ok && result.installing) return;
    if (result && result.ok && result.downloading) return;
    updateButton.disabled = false;
    updateButton.textContent = updateDownloaded ? "Перезапустить и обновить" : "Повторить";
    if (updateText) updateText.textContent = result && result.error || "Не удалось загрузить обновление.";
  }

  function mountUpdateBridge() {
    if (!isElectron || !window.PigeonDesktop || updateBanner) return;
    window.PigeonDesktop.onUpdateAvailable(info => {
      showUpdateBanner();
      if (updateText) updateText.textContent = "Доступна версия " + (info.version || "новая") + ".";
      updateButton.textContent = "Обновить";
      updateButton.disabled = false;
      updateDownloaded = false;
    });
    window.PigeonDesktop.onUpdateProgress(progress => {
      showUpdateBanner();
      const percent = Math.max(0, Math.min(100, Number(progress.percent) || 0));
      if (updateText) updateText.textContent = "Скачивание обновления: " + percent + "%";
      updateButton.textContent = "Скачивание…";
      updateButton.disabled = true;
    });
    window.PigeonDesktop.onUpdateDownloaded(info => {
      updateDownloaded = true;
      showUpdateBanner();
      if (updateText) updateText.textContent = "Версия " + (info.version || "обновление") + " загружена.";
      updateButton.textContent = "Перезапустить и обновить";
      updateButton.disabled = false;
    });
    window.PigeonDesktop.onUpdateError(info => {
      if (!updateBanner || !updateBanner.classList.contains("open")) return;
      if (updateText) updateText.textContent = info && info.message || "Ошибка обновления.";
      updateButton.textContent = "Повторить";
      updateButton.disabled = false;
    });
  }

  function enableDesktop() {
    if (!buildDesktopPanel()) return;
    root.classList.add("pm-desktop");
    updateDownloadRow();
    mountUpdateBridge();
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
    if (wallpaperObserver) {
      wallpaperObserver.disconnect();
      wallpaperObserver = null;
    }
  }

  function refreshMode() {
    if (isDesktop()) enableDesktop();
    else disableDesktop();
  }

  function handleDesktopShortcuts(event) {
    if (!isDesktop()) return;
    const key = String(event.key || "").toLowerCase();
    if ((event.ctrlKey || event.metaKey) && key === "k") {
      const search = document.getElementById("chat-search");
      if (!search) return;
      event.preventDefault();
      if (typeof window.switchTab === "function" && !document.getElementById("tab-0")?.classList.contains("active")) {
        window.switchTab(0);
      }
      search.focus();
      search.select();
      return;
    }
    if (key === "escape") {
      const modal = document.querySelector(".modal.active");
      if (modal && modal.id && typeof window.closeModal === "function") {
        window.closeModal(modal.id);
        return;
      }
      const sheet = document.querySelector(".bottom-sheet.active");
      if (sheet && sheet.id && typeof window.closeSheet === "function") {
        window.closeSheet(sheet.id);
        return;
      }
      if (chatWindow && chatWindow.classList.contains("active") && typeof window.closeChat === "function") {
        window.closeChat();
      }
    }
  }

  document.addEventListener("keydown", handleDesktopShortcuts);

  refreshMode();
  if (typeof wideScreen.addEventListener === "function") wideScreen.addEventListener("change", refreshMode);
  else if (typeof wideScreen.addListener === "function") wideScreen.addListener(refreshMode);
  window.addEventListener("resize", refreshMode, { passive: true });

  window.downloadPigeonWindows = downloadWindows;
})();
