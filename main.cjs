const {app,BrowserWindow,ipcMain,dialog,shell,protocol,net}=require('electron');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {autoUpdater}=require('electron-updater');
protocol.registerSchemesAsPrivileged([{scheme:'chronik',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);
const {PDFDocument,PDFTextField,PDFCheckBox,PDFDropdown,PDFOptionList,PDFRadioGroup}=require('pdf-lib');

app.setPath('userData',path.join(app.getPath('appData'),'spielleiterchronik'));

const official={
  dnd:'https://dnd.wizards.com/resources/character-sheets',
  pf:'https://downloads.paizo.com/RemasterPlayerCoreCharacterSheet.pdf',
  coc:'https://www.chaosium.com/cthulhu-character-sheets/',
  fate:'https://evilhat.com/fate-downloads/'
};
const templates={
  dnd:['D&D 5e · Deutsch','https://media.dndbeyond.com/compendium-images/marketing/DE_Character_Sheet.pdf'],
  dnd2024:['D&D 5e · 2024 Englisch','https://media.dndbeyond.com/compendium-images/phb/downloads/DnD_2024_Character-Sheet.pdf'],
  pf:['Pathfinder 2e · Player Core','https://downloads.paizo.com/RemasterPlayerCoreCharacterSheet.pdf'],
  coc:['Call of Cthulhu 7 · 1920er','https://downloads.chaosium.com/call-of-cthulhu/cha2300-investigator-sheets/CoC7_Investigator_Sheet_Standard_autocalc.pdf'],
  fate:['Fate Core','https://evilhat.com/wp-content/uploads/2022/03/Fate-Core-Character-Sheet-Formfillable.pdf']
};
const maxPdf=20*1024*1024;
let win;
let pdfSource;
let pending=Promise.resolve();
const statePath=()=>path.join(app.getPath('userData'),'chronik.json');
function clean(name){return String(name).replace(/[^\p{L}\p{N}._ -]/gu,'_').slice(0,90).replace(/[. ]+$/,'')||'Charakter';}

async function saveFile(name, extension, bytes){
  const {filePath,canceled}=await dialog.showSaveDialog(win,{defaultPath:clean(name)+'.'+extension,filters:[{name:extension.toUpperCase(),extensions:[extension]}]});
  if(canceled)return false;
  await fs.writeFile(filePath,bytes);
  return true;
}
async function appPdf(){
  const preview=await win.webContents.printToPDF({pageSize:'A4',printBackground:true,preferCSSPageSize:true});
  return preview;
}
async function filledPdf(values){
  if(!pdfSource)throw Error('Öffne zuerst eine PDF-Vorlage.');
  const document=await PDFDocument.load(pdfSource);
  const form=document.getForm();
  for(const f of form.getFields()){
    const v=Object.hasOwn(values?.fields||{},f.getName())?values.fields[f.getName()]:undefined;
    if(v===undefined)continue;
    if(f instanceof PDFTextField)f.setText(String(v));
    if(f instanceof PDFCheckBox)v?f.check():f.uncheck();
    if(f instanceof PDFDropdown||f instanceof PDFOptionList||f instanceof PDFRadioGroup){
      if(v&&f.getOptions().includes(v))f.select(v);
    }
  }
  const placements=values?.placements;
  if(Array.isArray(placements))for(const {page,x,y,text,size} of placements.slice(0,400)){
    if(!Number.isInteger(page)||page<0||page>=document.getPageCount()||![x,y,size].every(Number.isFinite)||typeof text!=='string')continue;
    const p=document.getPage(page);
    const {x:cx,y:cy,width,height}=p.getCropBox();
    if(x<cx||y<cy||x>cx+width||y>cy+height)continue;
    p.drawText(text.trim().slice(0,160),{x,y,size:Math.max(5,Math.min(24,size))});
  }
  return Buffer.from(await document.save());
}
function draft(to,name,pdf){
  if(!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(to)||/[\r\n]/.test(to))throw Error('Gib zuerst eine gültige Spieler-E-Mail-Adresse ein.');
  const boundary='chronik_'+require('node:crypto').randomUUID();
  const encoded=s=>Buffer.from(s).toString('base64');
  const file=clean(name).normalize('NFKD').replace(/[^a-zA-Z0-9._ -]/g,'_')+'.pdf';
  return ['X-Unsent: 1','To: '+to,'Subject: =?UTF-8?B?'+encoded('Charakterbogen – '+name.slice(0,50))+'?=',
    'MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="'+boundary+'"','',
    '--'+boundary,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',
    encoded('Hallo,\n\nim Anhang findest du deinen Charakterbogen.\n\nViele Grüße\n'),
    '--'+boundary,'Content-Type: application/pdf; name="'+file+'"','Content-Disposition: attachment; filename="'+file+'"',
    'Content-Transfer-Encoding: base64','',pdf.toString('base64').match(/.{1,76}/g).join('\r\n'),'--'+boundary+'--',''].join('\r\n');
}

ipcMain.handle('app:version',()=>app.getVersion().replace(/\.0$/,''));
ipcMain.handle('state:load',async()=>{
  try{return JSON.parse(await fs.readFile(statePath(),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;return null;}
});
ipcMain.handle('state:save',(_e,value)=>{
  const serialized=JSON.stringify(value);
  if(serialized.length>100_000_000)throw Error('Der lokale Datenspeicher ist zu groß. Entferne große Karten.');
  const write=async()=>{const file=statePath();await fs.writeFile(file+'.tmp',serialized);await fs.rename(file+'.tmp',file);};
  pending=pending.then(write,write);return pending;
});
ipcMain.handle('sheet:official',(_e,key)=>{if(official[key])return shell.openExternal(official[key]);});
async function describePdf(bytes,name){
  const document=await PDFDocument.load(bytes);
  const fields=document.getForm().getFields().flatMap(f=>{
    const name=f.getName();
    if(f instanceof PDFTextField)return [{name,type:'text',value:f.getText()||''}];
    if(f instanceof PDFCheckBox)return [{name,type:'checkbox',value:f.isChecked()}];
    if(f instanceof PDFDropdown||f instanceof PDFOptionList||f instanceof PDFRadioGroup)return [{name,type:'select',options:f.getOptions()}];
    return [];
  });
  pdfSource=bytes;
  return {name,fields,staticPdf:fields.length?null:bytes.toString('base64')};
}
ipcMain.handle('sheet:pick',async()=>{
  const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'PDF',extensions:['pdf']}]});
  if(r.canceled)return null;
  const file=r.filePaths[0];
  if((await fs.stat(file)).size>maxPdf)throw Error('Die PDF-Datei darf maximal 20 MB groß sein.');
  return describePdf(await fs.readFile(file),path.basename(file));
});
ipcMain.handle('sheet:template',async(_e,key)=>{
  if(!Object.hasOwn(templates,key))return null;
  const [name,url]=templates[key];
  const folder=path.join(app.getPath('userData'),'vorlagen');
  const cache=path.join(folder,key+'.pdf');
  try{return await describePdf(await fs.readFile(cache),name);}catch(e){if(e.code!=='ENOENT')throw e;}
  const response=await net.fetch(url,{signal:AbortSignal.timeout(25000)});
  if(!response.ok||Number(response.headers.get('content-length'))>maxPdf)throw Error('Die Verlagsvorlage konnte nicht geladen werden.');
  const chunks=[];let length=0;
  for await(const part of response.body){
    length+=part.byteLength;
    if(length>maxPdf)throw Error('Die Verlagsvorlage ist größer als 20 MB.');
    chunks.push(part);
  }
  const bytes=Buffer.concat(chunks,length);
  const info=await describePdf(bytes,name);
  await fs.mkdir(folder,{recursive:true});
  await fs.writeFile(cache,bytes);
  return info;
});
ipcMain.handle('sheet:export',async(_e,{name,values})=>saveFile(name,'pdf',values ? await filledPdf(values) : await appPdf()));
ipcMain.handle('sheet:mail',async(_e,{name,to,values})=>saveFile(name+'-E-Mail','eml',draft(to,name,values ? await filledPdf(values) : await appPdf())));

let updateReady=false;
let installing=false;
function updateStatus(s){if(win&&!win.isDestroyed())win.webContents.send('update:status',s);}
ipcMain.handle('update:apply',async(_event,value)=>{
  if(!updateReady||installing)return;
  installing=true;
  try{await pending; const serialized=JSON.stringify(value);
    if(serialized.length>100_000_000)throw Error('Daten zu groß');
    const f=statePath();await fs.writeFile(f+'.tmp',serialized);await fs.rename(f+'.tmp',f);
    autoUpdater.quitAndInstall(true,true);
  }catch(e){installing=false;throw e;}
});
function autoUpdates(){
  if(!app.isPackaged||process.platform!=='win32'||process.resourcesPath.includes('win-unpacked'))return;
  autoUpdater.autoDownload=true;
  autoUpdater.autoInstallOnAppQuit=true;
  autoUpdater.on('update-downloaded',()=>{
    updateReady=true;updateStatus('ready');
  });
  autoUpdater.on('error',()=>updateStatus('error'));
  const check=()=>autoUpdater.checkForUpdates().catch(()=>{});
  setTimeout(check,3500).unref();
  setInterval(check,60*60*1000).unref();
}

app.whenReady().then(()=>{
  const local=new Set(['index.html','style.css','app.js','regeln.js','wuerfel.js','pdfplatz.js']);
  protocol.handle('chronik',request=>{
    const url=new URL(request.url);
    if(url.hostname!=='app'||request.method!=='GET')return new Response(null,{status:404});
    const file=url.pathname.slice(1);
    if(local.has(file))return net.fetch(pathToFileURL(path.join(__dirname,file)).href);
    if(file==='pdf.mjs'||file==='pdf.worker.mjs')
      return net.fetch(pathToFileURL(require.resolve('pdfjs-dist/build/'+file)).href);
    return new Response(null,{status:404});
  });
  win=new BrowserWindow({width:1440,height:960,minWidth:830,minHeight:650,backgroundColor:'#151522',autoHideMenuBar:true,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',event=>event.preventDefault());
  win.loadURL('chronik://app/index.html').then(autoUpdates);
});
app.on('window-all-closed',()=>app.quit());
