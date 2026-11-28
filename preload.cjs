const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('chronik',{
  load:()=>ipcRenderer.invoke('state:load'),
  save:data=>ipcRenderer.invoke('state:save',data),
  official:system=>ipcRenderer.invoke('sheet:official',system),
  pick:()=>ipcRenderer.invoke('sheet:pick'),
  pdf:data=>ipcRenderer.invoke('sheet:export',data),
  mail:data=>ipcRenderer.invoke('sheet:mail',data)
});
