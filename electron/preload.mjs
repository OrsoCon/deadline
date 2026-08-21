import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("deadline", {
  saveBackup: (content) => ipcRenderer.invoke("save-backup", content),
  loadBackup: () => ipcRenderer.invoke("load-backup"),
});
