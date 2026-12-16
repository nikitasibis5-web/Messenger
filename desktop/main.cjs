const { app, BrowserWindow, shell } = require("electron");

const APP_URL = "https://nikitasibis5-web.github.io/Messenger/";
const APP_ORIGIN = new URL(APP_URL).origin;

app.setName("Pigeon Mail");
app.setAppUserModelId("com.pigeonmail.desktop");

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
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.once("ready-to-show", () => win.show());

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url !== APP_URL && url !== APP_ORIGIN && /^https:\/\//i.test(url)) {
      shell.openExternal(url).catch((error) => console.error("Could not open external link:", error));
    }
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    try {
      if (new URL(url).origin !== APP_ORIGIN) {
        event.preventDefault();
        shell.openExternal(url).catch((error) => console.error("Could not open external page:", error));
      }
    } catch {
      event.preventDefault();
    }
  });

  win.loadURL(APP_URL).catch((error) => {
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
