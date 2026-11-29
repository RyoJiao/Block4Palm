const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("aeroblockDesktop", {
  accountState: () => ipcRenderer.invoke("block4palm:account-state"),
  createAccount: (username, password) =>
    ipcRenderer.invoke("block4palm:account-create", username, password),
  exportCase: (payload) => ipcRenderer.invoke("block4palm:case-export", payload),
  saveDraft: (text) => ipcRenderer.invoke("block4palm:draft-save", text),
  readDraft: () => ipcRenderer.invoke("block4palm:draft-read"),
  login: (username, password) =>
    ipcRenderer.invoke("aeroblock:login", username, password),
  logout: () => ipcRenderer.invoke("aeroblock:logout"),
  changePassword: (oldPassword, newPassword) =>
    ipcRenderer.invoke("aeroblock:password", oldPassword, newPassword),
  setLanguage: (lang) => ipcRenderer.invoke("aeroblock:language", lang),
  copyText: (text) => ipcRenderer.invoke("aeroblock:copy", text),
  saveFile: (payload) => ipcRenderer.invoke("aeroblock:save", payload),
});
