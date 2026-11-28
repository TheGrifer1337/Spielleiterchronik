'use strict';
const $=id=>document.getElementById(id);
const uid=()=>crypto.randomUUID();
const text=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e;};
const button=(label,fn,cls)=>{const b=text('button',label,cls);b.type='button';b.onclick=fn;return b;};
const signed=n=>n>=0?'+'+n:String(n);
let state,tab='karte',saveTimer,formAction;
const campaign=()=>state.campaigns.find(c=>c.id===state.active);
const system=()=>systeme[campaign().system];
const actor=()=>campaign().actors.find(a=>a.id===campaign().actor);
const board=()=>campaign().maps.find(m=>m.id===campaign().map);
const labelSkill=n=>n.replaceAll('_',' ');
const message=(value)=>{$('status').textContent=value;};
const safe=fn=>async(...args)=>{try{return await fn(...args);}catch(e){message(e.message.replace(/^Error invoking remote method '[^']+': Error: /,''));}};
function saveSoon(){
  if(typeof sendPlayer==='function')sendPlayer();
  clearTimeout(saveTimer);
  saveTimer=setTimeout(safe(()=>chronik.save(state)),140);
}
window.addEventListener('pagehide',()=>{clearTimeout(saveTimer);if(state)chronik.save(state).catch(()=>{});});

function field(parent,label,value,kind,change,options={}){
  const l=text('label',label);
  const v=text(Array.isArray(kind)?'select':kind==='textarea'?'textarea':'input');
  if(Array.isArray(kind)){
    for(const [key,name] of kind)v.append(new Option(name,key));
  }else if(kind!=='textarea')v.type=kind;
  if(kind==='checkbox')v.checked=Boolean(value);
  else v.value=value??'';
  Object.assign(v,options);
  v.addEventListener('input',()=>change(kind==='checkbox'?v.checked:kind==='number'?v.valueAsNumber:v.value,v));
  l.append(v);parent.append(l);return v;
}
function card(parent,title){
  const node=text('div',undefined,'card');
  if(title)node.append(text('h2',title));
  parent.append(node);return node;
}
function fields(node){const f=text('div',undefined,'fields');node.append(f);return f;}
function empty(node,msg){node.append(text('p',msg,'empty'));}
function dialog(title,draw,action){
  $('dialogtitel').textContent=title;$('dialogfelder').replaceChildren();
  draw(fields($('dialogfelder')));formAction=action;$('dialog').showModal();
}
$('abbrechen').onclick=()=>$('dialog').close();
$('dialogform').onsubmit=e=>{e.preventDefault();formAction();$('dialog').close();};

let kontext;
function menueSchliessen(fokus=false){
  if(!kontext)return;
  const {element,ausloeser}=kontext;
  kontext=null;
  ausloeser.setAttribute('aria-expanded','false');
  element.remove();
  if(fokus&&ausloeser.isConnected)ausloeser.focus();
}

function rechtsklick(ausloeser,aktionen){
  ausloeser.setAttribute('aria-haspopup','menu');
  ausloeser.setAttribute('aria-expanded','false');
  function oeffnen(x,y){
    menueSchliessen();
    const menu=text('div',undefined,'kontextmenue');
    menu.setAttribute('role','menu');
    menu.setAttribute('aria-label','Aktionen für '+(ausloeser.title||ausloeser.textContent));
    kontext={element:menu,ausloeser};
    ausloeser.setAttribute('aria-expanded','true');
    for(const [name,run,klasse] of aktionen){
      const item=button(name,()=>{menueSchliessen(true);run();},klasse);
      item.setAttribute('role','menuitem');
      menu.append(item);
    }
    document.body.append(menu);
    menu.style.left=Math.max(4,Math.min(x,innerWidth-menu.offsetWidth-4))+'px';
    menu.style.top=Math.max(4,Math.min(y,innerHeight-menu.offsetHeight-4))+'px';
    menu.firstElementChild.focus();
    menu.onkeydown=e=>{
      const items=[...menu.children];
      const i=items.indexOf(document.activeElement);
      const target={ArrowDown:(i+1)%items.length,ArrowUp:(i+items.length-1)%items.length,Home:0,End:items.length-1}[e.key];
      if(target!==undefined){e.preventDefault();items[target].focus();}
      if(e.key==='Escape'){e.preventDefault();menueSchliessen(true);}
      if(e.key==='Tab')menueSchliessen(true);
    };
  }
  ausloeser.oncontextmenu=e=>{
    e.preventDefault();e.stopPropagation();
    oeffnen(e.clientX,e.clientY);
  };
  ausloeser.addEventListener('keydown',e=>{
    if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){
      e.preventDefault();
      const r=ausloeser.getBoundingClientRect();
      oeffnen(r.left,r.bottom);
    }
  });
}
document.addEventListener('pointerdown',e=>{if(kontext&&!kontext.element.contains(e.target))menueSchliessen();});
window.addEventListener('blur',()=>menueSchliessen());
window.addEventListener('resize',()=>menueSchliessen());

function umbenennen(titel,alt,setzen){
  let name=alt;
  dialog(titel,f=>field(f,'Neuer Name',alt,'text',(v,input)=>{
    name=v.trim();input.setCustomValidity(name?'':'Gib einen Namen ein.');
  },{required:true,maxLength:80}),()=>{if(name)setzen(name);});
}

function figurUmbenennen(c,a){
  umbenennen('Figur umbenennen',a.name,name=>{
    const alt=a.name;
    a.name=name;
    for(const begegnung of c.gm?.begegnungen||[]){
      for(const figur of begegnung.figuren)if(figur.ref===a.id&&figur.name===alt)figur.name=name;
    }
    saveSoon();render();
  });
}

function figurEntfernen(c,a){
  if(!confirm('„'+a.name+'“ samt Charakterbogen aus der Kampagne entfernen? Die Figur wird auch von allen Karten und aus Begegnungen entfernt. Würfelprotokolle bleiben erhalten.'))return;
  const index=c.actors.indexOf(a);
  c.actors=c.actors.filter(f=>f!==a);
  if(c.actor===a.id)c.actor=(c.actors[index]||c.actors.at(-1))?.id??null;
  for(const m of c.maps)m.tokens=m.tokens.filter(t=>t.a!==a.id);
  for(const b of c.gm?.begegnungen||[]){
    if(b.figuren.some(f=>f.ref===a.id&&f.id===b.turn))b.turn=null;
    b.figuren=b.figuren.filter(f=>f.ref!==a.id);
  }
  saveSoon();render();
}

function karteEntfernen(c,m){
  if(!confirm('Karte „'+m.name+'“ samt Kartenbild, Nebel und Spielsteinen entfernen? Die Charakterbögen bleiben erhalten.'))return;
  const index=c.maps.indexOf(m);
  c.maps=c.maps.filter(k=>k!==m);
  if(c.map===m.id)c.map=(c.maps[index]||c.maps.at(-1))?.id??null;
  saveSoon();renderMap();
}

function setTab(name){
  menueSchliessen();
  tab=name;
  for(const b of $('tabs').querySelectorAll('button'))b.setAttribute('aria-current',String(b.dataset.tab===name));
  for(const id of ['leitung','karte','bogen','log'])$(id).hidden=id!==name;
  if(name==='karte')renderMap();
  if(name==='leitung')renderGm();
  if(name==='bogen')renderSheet();
  if(name==='log')renderLog();
}
$('tabs').addEventListener('click',e=>{const t=e.target.closest('[data-tab]');if(t&&campaign())setTab(t.dataset.tab);});
function render(){
  const c=campaign();
  $('kampagnen').replaceChildren();
  for(const item of state.campaigns){
    const b=button(item.name,()=>{state.active=item.id;saveSoon();render();});
    b.setAttribute('aria-current',String(c===item));$('kampagnen').append(b);
  }
  $('besetzung').replaceChildren();
  $('figur').disabled=$('settings').disabled=!c;
  $('tabs').hidden=!c;
  if(!c){
    $('system').textContent='Offline';
    $('kontext').textContent='Kampagnen verwalten';
    $('titel').textContent='Beginne dein Abenteuer';
    for(const id of ['leitung','karte','bogen','log']){$(id).replaceChildren();$(id).hidden=id!=='karte';}
    $('karte').append(button('Erste Kampagne erstellen',newCampaign,'primary'));
    return;
  }
  const s=system();
  document.documentElement.style.setProperty('--accent',s.accent);
  $('system').textContent=s.name;$('kontext').textContent=s.name+' · '+c.actors.length+' Figuren';
  $('titel').textContent=c.name;
  for(const a of c.actors){
    const b=button((a.nsc?'◇ ':'◆ ')+a.name,()=>{c.actor=a.id;saveSoon();render();setTab('bogen');});
    b.setAttribute('aria-current',String(c.actor===a.id));
    rechtsklick(b,[['Umbenennen',()=>figurUmbenennen(c,a)],['Entfernen',()=>figurEntfernen(c,a),'gefahr']]);
    $('besetzung').append(b);
  }
  setTab(tab);
  sendPlayer();
}
function newCampaign(){
  const data={name:'',system:'dnd'};
  dialog('Kampagne erstellen',f=>{
    field(f,'Kampagnenname','','text',v=>data.name=v,{required:true,maxLength:80});
    field(f,'Rollenspiel','dnd',Object.entries(systeme).map(([id,s])=>[id,s.name]),v=>data.system=v);
  },()=>{
    const c={id:uid(),name:data.name.trim()||'Neue Kampagne',system:data.system,actors:[],maps:[],rolls:[],notes:''};
    state.campaigns.push(c);state.active=c.id;tab='karte';saveSoon();render();
  });
}
$('neue').onclick=newCampaign;
$('settings').onclick=()=>{
  const c=campaign();let name=c.name,notes=c.notes;
  dialog('Kampagnendetails',f=>{
    field(f,'Name',name,'text',v=>name=v,{required:true,maxLength:80});
    field(f,'Notizen',notes,'textarea',v=>notes=v,{maxLength:10000});
  },()=>{c.name=name.trim()||c.name;c.notes=notes;saveSoon();render();});
};
$('figur').onclick=()=>{
  const c=campaign(),s=system();
  const a={id:uid(),name:'',spieler:'',email:'',nsc:false,farbe:'#d4ad76',level:s.kind==='coc'?25:1,hp:0,hpmax:0,ac:0,
    klass:'',secondary:'',background:'',notizen:'',attrs:s.attrs.map(()=>s.kind==='coc'?50:s.kind==='pf'?0:10),skills:{},custom:[]};
  function finish(){
    c.actors.push(a);c.actor=a.id;tab='bogen';saveSoon();render();
  }
  dialog('Figur erstellen',f=>{
    const nameInput=field(f,'Name','','text',v=>a.name=v,{required:true,maxLength:80});
    function updateName(){nameInput.parentElement.hidden=s===systeme.dnd&&!a.nsc;nameInput.disabled=nameInput.parentElement.hidden;}
    field(f,'Typ','sc',[['sc','Spielerfigur'],['nsc','Nichtspielerfigur']],v=>{a.nsc=v==='nsc';updateName();});
    updateName();
  },()=>{
    if(s===systeme.dnd&&!a.nsc){queueMicrotask(()=>startDndAssistent(a,c,finish));return;}
    a.name=a.name.trim()||'Neue Figur';finish();
  });
};

function addMap(){
  const data={id:uid(),name:'',cols:20,rows:15,grid:true,tokens:[],image:'',ratio:4/3};
  dialog('Karte anlegen',f=>{
    field(f,'Kartenname','','text',v=>data.name=v,{required:true,maxLength:80});
    field(f,'Spalten',20,'number',v=>data.cols=v,{required:true,min:2,max:120,step:1});
    field(f,'Zeilen',15,'number',v=>data.rows=v,{required:true,min:2,max:120,step:1});
  },()=>{
    data.name=data.name.trim()||'Neue Karte';data.ratio=data.cols/data.rows;
    campaign().maps.push(data);campaign().map=data.id;saveSoon();renderMap();
  });
}
async function loadMapImage(file,m){
  if(!file||!/image\/(png|jpeg|webp)/.test(file.type)||file.size>32*1024*1024)throw Error('Wähle eine PNG-, JPEG- oder WebP-Karte bis 32 MB.');
  const img=await createImageBitmap(file);
  const c=text('canvas'),scale=Math.min(1,3200/Math.max(img.width,img.height));
  c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
  m.image=c.toDataURL('image/webp',.91);m.ratio=c.width/c.height;saveSoon();renderMap();
}
function renderMap(){
  const root=$('karte'),c=campaign(),m=board();
  menueSchliessen();
  root.replaceChildren();
  const liste=text('div',undefined,'kartenliste');
  liste.setAttribute('aria-label','Karten dieser Kampagne');
  root.append(liste);
  liste.append(button('＋ Karte',addMap,'primary'));
  for(const k of c.maps){
    const b=button(k.name,()=>{c.map=k.id;saveSoon();renderMap();});
    b.setAttribute('aria-current',String(k===m));
    rechtsklick(b,[['Umbenennen',()=>umbenennen('Karte umbenennen',k.name,name=>{k.name=name;saveSoon();renderMap();})],
      ['Entfernen',()=>karteEntfernen(c,k),'gefahr']]);
    liste.append(b);
  }
  const bar=text('div',undefined,'bar');root.append(bar);
  if(!m){empty(root,'Lege eine Karte an und füge ein Kartenbild oder Figuren hinzu.');return;}
  const zoom=field(bar,'Zoom (%)',m.zoom||100,'number',(v,e)=>{
    if(e.validity.valid){m.zoom=v;skaliere();saveSoon();}
  },{min:50,max:250,step:25,required:true});
  zoom.title='Zoomen und innerhalb der Karte scrollen';
  m.nebelfelder??=[];
  let nebelmodus='move';
  bar.append(button('Spielerfenster',safe(async()=>{playerMode='map';await chronik.playerOpen();await chronik.playerData(publicMap());})));
  field(bar,'Nebelmodus','move',[['move','Figuren bewegen'],['show','Felder aufdecken'],['hide','Felder verdecken']],v=>nebelmodus=v);
  bar.append(button('Alles verdecken',()=>{
    m.nebelAktiv=true;m.nebelfelder=Array.from({length:m.cols*m.rows},(_,i)=>[i%m.cols,Math.floor(i/m.cols)]);position();saveSoon();
  }),button('Alles aufdecken',()=>{m.nebelAktiv=false;m.nebelfelder=[];position();saveSoon();}));

  const image=text('input');image.type='file';image.accept='image/png,image/jpeg,image/webp';image.hidden=true;
  image.onchange=safe(()=>loadMapImage(image.files[0],m));bar.append(image,button('Kartenbild laden',()=>image.click()));
  field(bar,'Spalten',m.cols,'number',(v,input)=>{if(input.validity.valid){m.cols=v;saveSoon();position();}},{min:2,max:120,step:1,required:true});
  field(bar,'Zeilen',m.rows,'number',(v,input)=>{if(input.validity.valid){m.rows=v;saveSoon();position();}},{min:2,max:120,step:1,required:true});
  field(bar,'Raster',m.grid,'checkbox',v=>{m.grid=v;position();saveSoon();});
  const available=c.actors.filter(a=>!m.tokens.some(t=>t.a===a.id));
  if(available.length){
    let id=available[0].id;
    field(bar,'Figur',id,available.map(a=>[a.id,a.name]),v=>id=v);
    bar.append(button('Setzen',()=>{
      let slot=0;
      while(slot<m.cols*m.rows&&m.tokens.some(t=>t.x===slot%m.cols&&t.y===Math.floor(slot/m.cols)))slot++;
      m.tokens.push({a:id,x:slot<m.cols*m.rows?slot%m.cols:0,y:slot<m.cols*m.rows?Math.floor(slot/m.cols):0});
      saveSoon();renderMap();
    }));
  }
  const wrap=text('div',undefined,'board-wrap'),area=text('div',undefined,'board');
  area.style.setProperty('--ratio',String(m.ratio));
  function skaliere(){area.style.width=(m.zoom||100)+'%';area.style.maxWidth='none';}
  skaliere();
  if(m.image){const img=text('img');img.src=m.image;img.alt='';area.append(img);}
  const raster=text('div',undefined,'grid');
  const fog=text('canvas',undefined,'map-fog gm-fog');
  area.append(raster,fog);wrap.append(area);root.append(wrap);
  let zuletzt='';
  function streichen(e){
    if(nebelmodus==='move')return;
    const r=area.getBoundingClientRect();
    const x=Math.floor((e.clientX-r.left)*m.cols/r.width),y=Math.floor((e.clientY-r.top)*m.rows/r.height);
    if(x<0||y<0||x>=m.cols||y>=m.rows||zuletzt===x+','+y)return;
    zuletzt=x+','+y;
    const i=m.nebelfelder.findIndex(([a,b])=>a===x&&b===y);
    if(nebelmodus==='hide'&&i<0)m.nebelfelder.push([x,y]);
    if(nebelmodus==='show'&&i>=0)m.nebelfelder.splice(i,1);
    m.nebelAktiv=true;position();saveSoon();
  }
  area.onpointerdown=e=>{if(nebelmodus!=='move'&&e.button===0){zuletzt='';area.setPointerCapture(e.pointerId);streichen(e);}};
  area.onpointermove=e=>{if(area.hasPointerCapture(e.pointerId))streichen(e);};

  root.append(text('p','Figur ziehen oder mit den Pfeiltasten bewegen. Entf entfernt die Figur. Rechtsklick öffnet die Aktionen für den Spielstein.','note'));
  const figures=[];
  function position(){
    area.style.setProperty('--cols',m.cols);area.style.setProperty('--rows',m.rows);
    raster.hidden=!m.grid;
    fog.width=m.cols;fog.height=m.rows;
    const context=fog.getContext('2d');context.fillStyle='#17141d';
    if(m.nebelAktiv)for(const [x,y] of m.nebelfelder)context.fillRect(x,y,1,1);
    for(const [t,e] of figures){
      t.x=Math.max(0,Math.min(m.cols-1,t.x));t.y=Math.max(0,Math.min(m.rows-1,t.y));
      e.style.left=((t.x+.5)*100/m.cols)+'%';
      e.style.top=((t.y+.5)*100/m.rows)+'%';
    }
  }
  for(const t of m.tokens){
    const a=c.actors.find(v=>v.id===t.a);if(!a)continue;
    const token=button(a.name.slice(0,2).toUpperCase(),()=>{},'token'+(a.nsc?' nsc':''));
    token.setAttribute('aria-label',a.name);token.title=a.name+(a.nsc?' · NSC':'');token.style.setProperty('--token',a.farbe);
    token.onpointerdown=e=>{if(e.button!==0||nebelmodus!=='move')return;token.setPointerCapture(e.pointerId);};
    token.onpointermove=e=>{
      if(!token.hasPointerCapture(e.pointerId))return;
      const {left,top,width,height}=area.getBoundingClientRect();
      t.x=Math.floor((e.clientX-left)*m.cols/width);t.y=Math.floor((e.clientY-top)*m.rows/height);
      position();
    };
    token.onpointerup=token.onpointercancel=()=>saveSoon();
    function vomSpielfeld(){
      m.tokens=m.tokens.filter(v=>v!==t);saveSoon();renderMap();
    }
    rechtsklick(token,[['Umbenennen',()=>figurUmbenennen(c,a)],
      [t.hidden?'Für Spieler einblenden':'Für Spieler ausblenden',()=>{t.hidden=!t.hidden;saveSoon();renderMap();}],
      ['Von Karte entfernen',vomSpielfeld,'gefahr']]);
    token.classList.toggle('token-hidden',Boolean(t.hidden));
    token.onkeydown=e=>{
      const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(d){e.preventDefault();t.x+=d[0];t.y+=d[1];position();saveSoon();}
      if(e.key==='Delete'){e.preventDefault();vomSpielfeld();}
    };
    figures.push([t,token]);area.append(token);
  }
  position();
}
function modifiers(a,s,n){
  const custom=a.custom.includes(n);
  const st=s.skills[n];
  if(custom)return Number(a.skills[n]??0);
  if(s.kind==='coc')return Number(a.skills[n]??st);
  if(s.kind==='fate'||campaign().system==='frei')return Number(a.skills[n]??0);
  const raw=Number(a.attrs[st]??0);
  const basis=s.kind==='pf'?raw:Math.floor((raw-10)/2);
  const geuebt=s===systeme.dnd ? Number(dndDaten(a).geuebt[n]||0)*dndUebung(a.level) : 0;
  return basis+geuebt+Number(a.skills[n]??0);
}
function skillNames(a,s){return [...new Set([...Object.keys(s.skills),...a.custom])];}

let pdf;
function renderSheet(){
  const root=$('bogen'),a=actor(),s=system(),c=campaign();
  const istDnd=s===systeme.dnd;
  let vorschau, vorschauTimer;
  const direkt=()=>{clearTimeout(vorschauTimer);vorschauTimer=setTimeout(()=>vorschau?.(),180);};
  root.replaceChildren();pdf=null;
  if(!a){empty(root,'Wähle links eine Figur oder erstelle eine neue.');return;}
  const head=text('div',undefined,'sheet-head');
  const exports=text('div',undefined,'row');
  head.append(text('h2',a.name+' · '+(a.nsc?'NSC':'Spielerfigur')),exports);
  root.append(head);
  exports.append(button('PDF exportieren',safe(()=>doExport(false,istDnd?'dnd':false)), 'primary'),button('E-Mail-Entwurf mit PDF',safe(()=>doExport(true,istDnd?'dnd':false))));
  const official=card(root,'Original-Charakterbogen');
  official.append(text('p','Öffne die zum System passende Originalvorlage. Bei D&D werden die Werte der Figur automatisch eingetragen.','note'));
  const actions=text('div',undefined,'row');
  const fill=text('div');
  official.append(actions,fill);
  if(s.official){
    actions.append(button(c.system==='dnd'?'D&D-5e-Original (Deutsch) bearbeiten':'Originalbogen bearbeiten',()=>openOriginal(c.system),'primary'));
    if(c.system==='dnd')actions.append(button('D&D 2024 (Englisch)',()=>openOriginal('dnd2024')));
    actions.append(button('Verlagsseite',safe(()=>chronik.official(c.system))));
  }
  actions.append(button('Eigenes PDF importieren',()=>openOriginal(null)));
  const base=fields(card(root,'Figurendaten'));
  const actorField=(parent,title,key,kind,props)=>field(parent,title,a[key],kind,(v,input)=>{
    if(input.validity.valid){a[key]=v;direkt();if(key==='level')showSkills();if(key==='name'){head.querySelector('h2').textContent=v||'Figur';const active=$('besetzung').querySelector('[aria-current=true]');if(active)active.textContent=(a.nsc?'◇ ':'◆ ')+v;}saveSoon();}
  },props);
  const n=(parent,title,key,min=-100,max=999)=>actorField(parent,title,key,'number',{min,max,step:1,required:true});
  actorField(base,'Charaktername','name','text',{maxLength:80,required:true});
  actorField(base,'Spielername','spieler','text',{maxLength:80});
  actorField(base,'Spieler-E-Mail','email','email',{maxLength:150});
  actorField(base,s.klass,'klass','text',{maxLength:80});
  actorField(base,s.secondary,'secondary','text',{maxLength:80});
  n(base,s.level,'level',0);
  n(base,s.defense,'ac',0);
  n(base,'Trefferpunkte','hp',0);
  n(base,'Max. Trefferpunkte','hpmax',0);
  actorField(base,'Tokenfarbe','farbe','color');
  if(istDnd){
    const d=dndDaten(a);
    const dat=fields(card(root,'D&D · Werte für den Originalbogen'));
    for(const [key,label,type] of [['herkunft','Hintergrund (Name)','text'],['unterklasse','Unterklasse','text'],
      ['ep','Erfahrungspunkte','number'],['temp','Temporäre TP','number'],['initiative','Initiative (leer = GE-Mod.)','number'],
      ['speed','Bewegungsrate','number'],['groesse','Größe','text'],['sprache','Sprachen','text'],
      ['ausruestung','Ausrüstung','textarea'],['merkmale','Klassenmerkmale','textarea']]){
      field(dat,label,d[key],type,(v,input)=>{if(input.validity.valid){d[key]=type==='number'&&!Number.isFinite(v)?null:v;saveSoon();direkt();}},
        type==='number'?{min:key==='initiative'?-20:0,max:1000000,step:1}:{maxLength:type==='textarea'?5000:150});
    }
    field(dat,'Attribut zum Zauberwirken',d.zauberattr,[['','Keins'],...attribute.map((n,i)=>[String(i),n])],v=>{d.zauberattr=v;saveSoon();direkt();});
    const spellCard=card(root);
    const spellDetail=text('details');
    spellDetail.append(text('summary','Zauber im Originalbogen'));
    spellCard.append(spellDetail);
    const spells=fields(spellDetail);
    for(const i of [0,1,2,3,4,5,6,7,8,9]){
      field(spells,i===0?'Zaubertricks':'Zauber · Grad '+i,(d.zauber||[]).filter(z=>z.grad===i).map(z=>z.name).join('\n'),'textarea',v=>{
        d.zauber=[...(d.zauber||[]).filter(z=>z.grad!==i),...v.split('\n').map(n=>n.trim()).filter(Boolean).slice(0,28).map(name=>({grad:i,name}))];
        saveSoon();direkt();
      },{maxLength:1800,placeholder:'Ein Zauber pro Zeile'});
    }
    const saves=fields(card(root,'Geübte Rettungswürfe'));
    attribute.forEach((label,i)=>field(saves,label,d.retter[i],'checkbox',v=>{d.retter[i]=v;saveSoon();direkt();}));
  }
  const details=fields(card(root,'Hintergrund und Ausrüstung'));
  actorField(details,'Hintergrund / Aspekte','background','textarea',{maxLength:10000});
  actorField(details,'Ausrüstung, Zauber und Notizen','notizen','textarea',{maxLength:18000});
  if(s.attrs.length){
    const attrs=fields(card(root,'Attribute'));
    s.attrs.forEach((name,i)=>field(attrs,s.kind==='pf'?name+' (Mod.)':name,a.attrs[i],'number',(v,input)=>{
      if(input.validity.valid){a.attrs[i]=v;saveSoon();showSkills();direkt();}
    },{min:s.kind==='pf'?-10:0,max:s.kind==='pf'?20:100,required:true,step:1}));
  }
  const block=card(root,'Fertigkeiten');
  const toolbar=text('div',undefined,'bar');block.append(toolbar);
  let ziel=s.kind==='fate'?2:15,modus='normal';
  if(s.kind!=='coc')field(toolbar,s.kind==='fate'?'Opposition':'Schwierigkeit',ziel,'number',v=>ziel=v,{min:-100,max:200,step:1,required:true});
  if(s.kind==='d20'){
    field(toolbar,'Wurfmodus',modus,[['normal','Normal'],['besser','Vorteil'],['schlechter','Nachteil']],v=>modus=v);
  }
  toolbar.append(button('＋ Eigene Fertigkeit',()=>{
    let name='';
    dialog('Eigene Fertigkeit',f=>field(f,'Name','','text',v=>name=v,{maxLength:70,required:true}),()=>{
      const n=name.trim();if(n&&!skillNames(a,s).includes(n)){a.custom.push(n);saveSoon();renderSheet();}
    });
  }));
  const help=s.kind==='coc'?'Der Prozentwert ist das Ziel.':s.kind==='pf'?'Bonusfeld für Stufe, Rang, Gegenstände und situative Modifikatoren.':c.system==='dnd'?'Wähle Geübt oder Expertise. Zusätzliche Boni trägst du im Zahlenfeld ein.':'Der Wert wird zum Wurf addiert.';
  block.append(text('p',help,'note'));
  const grid=text('div',undefined,'skills');block.append(grid);
  function showSkills(){
    grid.replaceChildren();
    for(const name of skillNames(a,s)){
      const row=text('div',undefined,'skill');
      const b=button('',()=>{if(s.kind!=='coc'&&!Number.isFinite(ziel)){message('Gib eine Schwierigkeit ein.');return;}return roll(a,name,ziel,modus);});
      const refresh=()=>{const v=modifiers(a,s,name);b.textContent=labelSkill(name)+' · '+(s.kind==='coc'?v+' %':signed(v));};
      refresh();row.append(b);
      const input=text('input');input.type='number';input.min=s.kind==='coc'?0:-100;input.max=100;input.step=1;input.required=true;
      input.value=a.skills[name]??(s.kind==='coc'?s.skills[name]??0:0);input.setAttribute('aria-label',(s.kind==='coc'?'Prozentwert ':'Zusatzbonus ')+labelSkill(name));
      input.oninput=()=>{if(input.validity.valid){a.skills[name]=input.valueAsNumber;refresh();saveSoon();direkt();}};
      row.append(input);
      if(istDnd && !a.custom.includes(name)){
        const d=dndDaten(a);
        const choice=field(row,'',String(d.geuebt[name]||0),[['0','Ungeübt'],['1','Geübt'],['2','Expertise']],v=>{d.geuebt[name]=Number(v);refresh();saveSoon();direkt();});
        choice.setAttribute('aria-label','Übung in '+labelSkill(name));
      }
      grid.append(row);
    }
  }
  showSkills();
  async function openOriginal(key){
    for(const b of actions.querySelectorAll('button'))b.disabled=true;
    await safe(async()=>{
      const info=await (key?chronik.template(key):chronik.pick());
      if(!info||actor()!==a||!fill.isConnected)return;
      a.official??={};
      const values=key?(a.official[key]??={fields:{},placements:[]}):{fields:{},placements:[]};
      const changed=()=>{if(key)saveSoon();};
      vorschau=null;
      pdf={selected:info,values,key};
      fill.replaceChildren(text('h3',info.name));
      if(info.staticPdf)vorschau=await statischesBlatt(fill,info.staticPdf,values.placements,changed,
        key==='dnd'||key==='dnd2024'?()=>automatischeWerte():undefined);
      const f=fields(fill);
      const defaults=key==='fate'?{Name:a.name,'Aspect 1':a.klass,'Aspect 2':a.secondary}:
        key==='coc'?{investigator_name:a.name,investigator_occupation:a.klass,investigator_birthplace:a.secondary,investigator_age:a.level,attribute_hit_point_max:a.hpmax,attribute_hit_point_current:a.hp}:{};
      for(const spec of info.fields){
        const type=spec.type==='select'?[['','—'],...spec.options.map(x=>[x,x])]:spec.type;
        if(!Object.hasOwn(values.fields,spec.name)&&Object.hasOwn(defaults,spec.name))values.fields[spec.name]=defaults[spec.name];
        field(f,spec.name,values.fields[spec.name]??spec.value,type,v=>{Object.defineProperty(values.fields,spec.name,{value:v,writable:true,enumerable:true,configurable:true});changed();});
      }
      changed();
      fill.append(button('Original als PDF exportieren',safe(()=>doExport(false,true))),button('E-Mail-Entwurf mit Original',safe(()=>doExport(true,true))));
    })();
    for(const b of actions.querySelectorAll('button'))b.disabled=false;
  }

  const automatischeWerte=()=>dndPlacements(a,n=>modifiers(a,s,n));
  async function doExport(asMail,quelle){
    let values=null;
    if(quelle==='dnd'){
      const manuell=a.official?.dnd;
      values={template:'dnd',placements:[...automatischeWerte(),...(manuell?.placements||[])]};
    }else if(quelle===true){
      const auto=pdf.key==='dnd'||pdf.key==='dnd2024'?automatischeWerte():[];
      values={...pdf.values,template:pdf.key,placements:[...auto,...pdf.values.placements]};
    }
    if(!values)fillPrint(a,c,s);
    const payload={name:a.name,to:a.email,values};
    const ok=await (asMail?chronik.mail(payload):chronik.pdf(payload));
    if(ok)message(asMail?'E-Mail-Entwurf gespeichert. Öffne die EML in deiner Mail-App.':'PDF gespeichert.');
  }
}
function fillPrint(a,c,s){
  const node=$('export');
  node.replaceChildren(text('h1',a.name),text('p',c.name+' · '+s.name+' · '+(a.nsc?'NSC':a.spieler||'Spielerfigur')));
  const values=[[s.klass,a.klass],[s.secondary,a.secondary],[s.level,a.level],[s.defense,a.ac],['Trefferpunkte',a.hp+' / '+a.hpmax],...s.attrs.map((n,i)=>[n,a.attrs[i]])];
  for(const [n,v] of values)if(v!=='')node.append(text('p',n+' · '+v));
  node.append(text('h2','Fertigkeiten'));
  const table=text('table'),body=table.createTBody();
  for(const n of skillNames(a,s)){const r=body.insertRow();r.insertCell().textContent=labelSkill(n);r.insertCell().textContent=String(modifiers(a,s,n));}
  node.append(table,text('h2','Hintergrund und Ausrüstung'),text('p',[a.background,a.notizen].filter(Boolean).join('\n\n'),'sheet-notes'));
}
async function roll(a,name,ziel,modus){
  const c=campaign(),s=system(),wert=modifiers(a,s,name);
  const random=()=>{
    const n=new Uint32Array(1);crypto.getRandomValues(n);return n[0]/4294967296;
  };
  const r=würfle(s,wert,ziel,s.kind==='coc'?0:wert,modus,random);
  $('wurftitel').textContent=a.name+' · '+labelSkill(name);$('ergebnis').textContent='Würfelt …';$('wurf').showModal();
  await animiere($('dice'),s.dice,r.einzeln,s.accent);
  const detail=(s.kind==='coc'?r.roh+' / '+wert+' %':r.roh+' '+signed(wert)+' = '+r.total+' · SG '+ziel)+' · '+r.grad;
  $('ergebnis').textContent=detail;
  c.rolls.unshift({actor:a.name,skill:labelSkill(name),detail,date:new Date().toISOString()});
  c.rolls=c.rolls.slice(0,150);saveSoon();
}
$('wurfzu').onclick=()=>$('wurf').close();
function renderLog(){
  const root=$('log');root.replaceChildren();
  const pane=card(root,'Würfelprotokoll');
  if(!campaign().rolls.length){empty(pane,'Hier erscheinen die Proben dieser Kampagne.');return;}
  for(const r of campaign().rolls){
    const row=text('div',undefined,'rollrow');
    row.append(text('strong',r.actor+' · '+r.skill),text('span',r.detail),text('small',new Date(r.date).toLocaleString('de-DE'),'muted'));
    pane.append(row);
  }
}
safe(async()=>{state=await chronik.load()||{campaigns:[],active:null};render();})();

let updateTimer;
let naechsterVersuch=0;
chronik.onUpdate(status=>{
  if(status!=='ready')return;
  message('Update geladen · startet automatisch, wenn du kurz pausierst.');
  naechsterVersuch=Date.now()+15000;
  clearInterval(updateTimer);
  updateTimer=setInterval(async()=>{
    if(!state||Date.now()<naechsterVersuch||document.querySelector('dialog[open]'))return;
    clearInterval(updateTimer);
    message('Update wird installiert …');
    await safe(()=>chronik.applyUpdate(state))();
  },1000);
});
for(const event of ['pointerdown','keydown','input'])document.addEventListener(event,()=>{
  if(naechsterVersuch)naechsterVersuch=Date.now()+15000;
});
safe(async()=>{$('version').textContent='v'+await chronik.version();})();
