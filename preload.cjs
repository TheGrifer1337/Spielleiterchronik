const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('chronik',{
  playerOpen:()=>ipcRenderer.invoke('player:open'),
  playerData:data=>ipcRenderer.invoke('player:publish',data),
  version:()=>ipcRenderer.invoke('app:version'),
  onUpdate:callback=>ipcRenderer.on('update:status',(_event,s)=>callback(s)),
  applyUpdate:data=>ipcRenderer.invoke('update:apply',data),
  load:()=>ipcRenderer.invoke('state:load'),
  save:data=>ipcRenderer.invoke('state:save',data),
  official:system=>ipcRenderer.invoke('sheet:official',system),
  template:key=>ipcRenderer.invoke('sheet:template',key),
  pick:()=>ipcRenderer.invoke('sheet:pick'),
  pdf:data=>ipcRenderer.invoke('sheet:export',data),
  mail:data=>ipcRenderer.invoke('sheet:mail',data)
});
