const { app, BrowserWindow, shell, ipcMain } = require("electron");
const { autoUpdater } = require("electron-updater");
const path = require("node:path");

const APP_URL = "https://nikitasibis5-web.github.io/Messenger/";
const APP_ORIGIN = new URL(APP_URL).origin;

app.setName("Pigeon Mail");
app.setAppUserModelId("com.pigeonmail.desktop");

let mainWindow = null;
let updateDownloaded = false;
let updateCheckInterval = null;

autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = false;
autoUpdater.allowPrerelease = false;

function notifyRenderer(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

autoUpdater.on("update-available", info => {
  updateDownloaded = false;
  notifyRenderer("pigeon:desktop-update-available", {
    version: info.version || "",
    releaseName: info.releaseName || ""
  });
});

autoUpdater.on("download-progress", progress => {
  notifyRenderer("pigeon:desktop-update-progress", {
    percent: Math.max(0, Math.min(100, Math.round(progress.percent || 0)))
  });
});

autoUpdater.on("update-downloaded", info => {
  updateDownloaded = true;
  notifyRenderer("pigeon:desktop-update-downloaded", {
    version: info.version || ""
  });
});

autoUpdater.on("error", error => {
  console.error("Pigeon Mail updater:", error);
  notifyRenderer("pigeon:desktop-update-error", {
    message: String(error && error.message || "Не удалось проверить обновление")
  });
});

ipcMain.handle("pigeon:check-update", async () => {
  if (!app.isPackaged) return { ok: false, error: "Обновления доступны в установленной версии." };
  try {
    const result = await autoUpdater.checkForUpdates();
    return { ok: true, version: result && result.updateInfo && result.updateInfo.version || "" };
  } catch (error) {
    return { ok: false, error: String(error && error.message || error) };
  }
});

ipcMain.handle("pigeon:install-update", async () => {
  if (updateDownloaded) {
    autoUpdater.quitAndInstall(false, true);
    return { ok: true, installing: true };
  }
  try {
    await autoUpdater.downloadUpdate();
    return { ok: true, downloading: true };
  } catch (error) {
    return { ok: false, error: String(error && error.message || error) };
  }
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 980,
    minHeight: 680,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#0a0a0f",
    title: "Pigeon Mail",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow = win;
  win.once("ready-to-show", () => win.show());

  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      if (new URL(url).origin !== APP_ORIGIN) {
        shell.openExternal(url).catch(error => console.error("Open external URL:", error));
      }
    } catch (error) {
      console.warn("Blocked invalid external URL:", error);
    }
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    try {
      if (new URL(url).origin !== APP_ORIGIN) {
        event.preventDefault();
        shell.openExternal(url).catch(error => console.error("Open external page:", error));
      }
    } catch {
      event.preventDefault();
    }
  });

  win.webContents.on("did-finish-load", () => {
    if (app.isPackaged) {
      const checkUpdates = () => autoUpdater.checkForUpdates()
        .catch(error => console.warn("Update check skipped:", error));
      setTimeout(checkUpdates, 3500);
      if (!updateCheckInterval) updateCheckInterval = setInterval(checkUpdates, 30 * 60 * 1000);
    }
  });

  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });

  win.loadURL(APP_URL).catch(error => {
    console.error("Pigeon Mail could not load:", error);
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
