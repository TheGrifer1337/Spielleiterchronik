const {app,BrowserWindow,ipcMain,dialog,shell}=require('electron');
const fs=require('node:fs/promises');
const path=require('node:path');
const {PDFDocument,PDFTextField,PDFCheckBox,PDFDropdown,PDFOptionList,PDFRadioGroup}=require('pdf-lib');

const official={
  dnd:'https://dnd.wizards.com/resources/character-sheets',
  pf:'https://downloads.paizo.com/RemasterPlayerCoreCharacterSheet.pdf',
  coc:'https://www.chaosium.com/cthulhu-character-sheets/'
};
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
    const v=values?.[f.getName()];
    if(v===undefined)continue;
    if(f instanceof PDFTextField)f.setText(String(v));
    if(f instanceof PDFCheckBox)v?f.check():f.uncheck();
    if(f instanceof PDFDropdown||f instanceof PDFOptionList||f instanceof PDFRadioGroup){
      if(v&&f.getOptions().includes(v))f.select(v);
    }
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
ipcMain.handle('sheet:pick',async()=>{
  const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'PDF',extensions:['pdf']}]});
  if(r.canceled)return null;
  const file=r.filePaths[0];
  if((await fs.stat(file)).size>20*1024*1024)throw Error('Die PDF-Datei darf maximal 20 MB groß sein.');
  const bytes=await fs.readFile(file);
  const document=await PDFDocument.load(bytes);
  const fields=document.getForm().getFields().flatMap(f=>{
    const name=f.getName();
    if(f instanceof PDFTextField)return [{name,type:'text',value:f.getText()||''}];
    if(f instanceof PDFCheckBox)return [{name,type:'checkbox',value:f.isChecked()}];
    if(f instanceof PDFDropdown||f instanceof PDFOptionList||f instanceof PDFRadioGroup)return [{name,type:'select',options:f.getOptions()}];
    return [];
  });
  if(!fields.length)throw Error('Dieses PDF hat keine unterstützten ausfüllbaren Formularfelder.');
  pdfSource=bytes;
  return {name:path.basename(file),fields};
});
ipcMain.handle('sheet:export',async(_e,{name,values})=>saveFile(name,'pdf',values ? await filledPdf(values) : await appPdf()));
ipcMain.handle('sheet:mail',async(_e,{name,to,values})=>saveFile(name+'-E-Mail','eml',draft(to,name,values ? await filledPdf(values) : await appPdf())));

app.whenReady().then(()=>{
  win=new BrowserWindow({width:1440,height:960,minWidth:830,minHeight:650,backgroundColor:'#151522',autoHideMenuBar:true,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',event=>event.preventDefault());
  win.loadFile('index.html');
});
app.on('window-all-closed',()=>app.quit());
