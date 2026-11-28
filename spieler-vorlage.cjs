const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('spieler',{onData:cb=>ipcRenderer.on('player:data',(_event,data)=>cb(data))});
