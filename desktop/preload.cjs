const { contextBridge, ipcRenderer } = require("electron");

function subscribe(channel, callback) {
  if (typeof callback !== "function") return () => {};
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld("PigeonDesktop", Object.freeze({
  checkForUpdates: () => ipcRenderer.invoke("pigeon:check-update"),
  installUpdate: () => ipcRenderer.invoke("pigeon:install-update"),
  onUpdateAvailable: callback => subscribe("pigeon:desktop-update-available", callback),
  onUpdateProgress: callback => subscribe("pigeon:desktop-update-progress", callback),
  onUpdateDownloaded: callback => subscribe("pigeon:desktop-update-downloaded", callback),
  onUpdateError: callback => subscribe("pigeon:desktop-update-error", callback)
}));
