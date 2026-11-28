'use strict';

let playerMode=null;
function gm(c) {
  return c.gm ??= {eintraege:[],begegnungen:[],aktiv:null};
}
function renderGm(){
  const root=$('leitung'),c=campaign(),data=gm(c);
  root.replaceChildren();
  const top=card(root,'Sitzungsbuch');
  const add=button('＋ Eintrag',()=>{
    const entry={id:uid(),typ:'Sitzung',name:'',text:'',status:'Offen'};
    dialog('Eintrag anlegen',f=>{
      field(f,'Titel','','text',v=>entry.name=v,{required:true,maxLength:90});
      field(f,'Kategorie',entry.typ,['Sitzung','Quest','Ort','NSC','Handout'].map(n=>[n,n]),v=>entry.typ=v);
    },()=>{entry.name=entry.name.trim()||'Eintrag';data.eintraege.push(entry);saveSoon();renderGm();});
  },'primary');
  top.append(add);
  const filter=text('select');filter.setAttribute('aria-label','Einträge filtern');
  for(const typ of ['Alle','Sitzung','Quest','Ort','NSC','Handout'])filter.append(new Option(typ,typ));
  top.append(filter);
  const entries=text('div');top.append(entries);
  function drawEntries(){
    entries.replaceChildren();
    const list=data.eintraege.filter(e=>filter.value==='Alle'||e.typ===filter.value);
    if(!list.length)empty(entries,'Hier sammelst du Sitzungsnotizen, Quests und Orte.');
    for(const e of list){
      const details=text('details');details.append(text('summary',e.typ+' · '+e.name+(e.typ==='Quest'?' · '+e.status:'')));
      const f=fields(details);
      field(f,'Titel',e.name,'text',v=>{e.name=v;details.firstChild.textContent=e.typ+' · '+v;saveSoon();},{maxLength:90});
      if(e.typ==='Quest')field(f,'Status',e.status,['Offen','Aktiv','Erledigt'].map(n=>[n,n]),v=>{e.status=v;details.firstChild.textContent='Quest · '+e.name+' · '+v;saveSoon();});
      const note=fields(details);
      field(note,'Inhalt',e.text,'textarea',v=>{e.text=v;saveSoon();},{maxLength:22000});
      if(e.typ==='Handout')details.append(button('Im Spielerfenster zeigen',safe(async()=>{
        playerMode='handout';
        await chronik.playerOpen();
        await chronik.playerData({handout:{name:e.name,text:e.text}});
      })));
      details.append(button('Eintrag entfernen',()=>{
        if(!confirm('Diesen Eintrag entfernen?'))return;
        data.eintraege=data.eintraege.filter(x=>x.id!==e.id);saveSoon();drawEntries();
      }));
      entries.append(details);
    }
  }
  filter.onchange=drawEntries;drawEntries();

  const roller=card(root,'Freie Würfelprobe');
  const rollform=fields(roller);
  let formula='1W20';
  field(rollform,'Würfelformel',formula,'text',v=>formula=v,{maxLength:24,placeholder:'2W6+3'});
  const result=text('p',undefined,'note');
  roller.append(button('Würfeln',()=>{
    const m=/^(\d{1,2})[wWdD](4|6|8|10|12|20|100)\s*([+-]\s*\d{1,3})?$/.exec(formula.trim());
    if(!m||Number(m[1])<1||Number(m[1])>40){result.textContent='Gib eine Formel wie 2W6+3 ein (1 bis 40 Würfel).';return;}
    const rolls=Array.from({length:Number(m[1])},()=>freierWurf(Number(m[2])));
    const mod=m[3]?Number(m[3].replaceAll(' ','')):0;
    const total=rolls.reduce((a,b)=>a+b,mod);
    const detail=rolls.join(', ')+(mod?' · Modifikator '+signed(mod):'')+' = '+total;
    result.textContent=detail;
    c.rolls.unshift({actor:'Spielleitung',skill:formula,detail,date:new Date().toISOString()});c.rolls=c.rolls.slice(0,150);
    saveSoon();
  },'primary'),result);
  const combat=card(root,'Initiative und Begegnungen');
  const bar=text('div',undefined,'bar');combat.append(bar);
  bar.append(button('＋ Begegnung',()=>{
    let name='';
    dialog('Begegnung erstellen',f=>field(f,'Name','','text',v=>name=v,{required:true,maxLength:80}),()=>{
      const b={id:uid(),name:name.trim()||'Begegnung',runde:1,turn:null,figuren:[]};
      data.begegnungen.push(b);data.aktiv=b.id;saveSoon();renderGm();
    });
  },'primary'));
  const b=data.begegnungen.find(x=>x.id===data.aktiv);
  if(!b)return;
  field(bar,'Begegnung',b.id,data.begegnungen.map(e=>[e.id,e.name]),v=>{data.aktiv=v;saveSoon();renderGm();});
  const kaempfer=c.actors;
  if(kaempfer.length){
    let id=kaempfer[0].id;
    field(bar,'Figur',id,kaempfer.map(a=>[a.id,a.name]),v=>id=v);
    bar.append(button('Hinzufügen',()=>{
      const a=kaempfer.find(x=>x.id===id);
      b.figuren.push({id:uid(),ref:a.id,name:a.name,ini:0,hp:a.hp,max:a.hpmax,zustand:''});saveSoon();renderGm();
    }));
  }
  const order=()=>[...b.figuren].sort((a,z)=>z.ini-a.ini);
  const teil=order();
  const aktuell=teil.find(x=>x.id===b.turn);
  combat.append(text('h3','Runde '+b.runde+(aktuell?' · '+aktuell.name+' ist dran':'')));
  const next=button(aktuell?'Nächster Zug':'Initiative starten',()=>{
    const reihenfolge=order();
    const n=reihenfolge.findIndex(x=>x.id===b.turn);
    if(n===reihenfolge.length-1&&n>=0)b.runde++;
    b.turn=reihenfolge[(n+1)%reihenfolge.length].id;saveSoon();renderGm();
  });
  next.disabled=!teil.length;
  const alle=button('Initiative auswürfeln',()=>{
    for(const f of b.figuren){
      const a=kaempfer.find(x=>x.id===f.ref);
      const mod=a&&c.system==='dnd'?dndDaten(a).initiative??dndAttribut(a.attrs[1]):0;
      f.ini=freierWurf(20)+mod;
    }
    saveSoon();renderGm();
  });
  alle.disabled=!teil.length||!['dnd','pf','frei'].includes(c.system);
  combat.append(alle);
  combat.append(next,button('Runden zurücksetzen',()=>{b.runde=1;b.turn=null;saveSoon();renderGm();}));
  for(const x of teil){
    const row=fields(combat);row.classList.add('combat-row');
    if(x.id===b.turn)row.classList.add('active-turn');
    field(row,'Name',x.name,'text',v=>{x.name=v;saveSoon();},{maxLength:80});
    for(const [key,label,min] of [['ini','Initiative',-50],['hp','TP',0],['max','Max. TP',0]]){
      const input=field(row,label,x[key],'number',(v,e)=>{if(e.validity.valid){x[key]=v;saveSoon();}},{min,max:999,step:1,required:true});
      if(key==='ini')input.addEventListener('change',renderGm);
    }
    field(row,'Zustände',x.zustand,'text',v=>{x.zustand=v;saveSoon();},{maxLength:150});
    row.append(button('Entfernen',()=>{b.figuren=b.figuren.filter(v=>v.id!==x.id);if(b.turn===x.id)b.turn=null;saveSoon();renderGm();}));
  }
}

function publicMap() {
  const c=campaign(),m=board();
  if(!m)return {empty:true};
  return {name:m.name,ratio:m.ratio,cols:m.cols,rows:m.rows,grid:m.grid,image:m.image,
    nebelfelder:m.nebelAktiv?m.nebelfelder:[],
    tokens:m.tokens.flatMap(t=>{
      const a=c.actors.find(x=>x.id===t.a);
      return !a||t.hidden?[]:[{x:t.x,y:t.y,name:a.name,farbe:a.farbe,nsc:a.nsc}];
    })};
}
function sendPlayer(){if(playerMode==='map'&&state&&campaign())chronik.playerData(publicMap()).catch(()=>{});}

function freierWurf(seiten){
  const buffer=new Uint32Array(1);
  const limit=4294967296-(4294967296%seiten);
  do{crypto.getRandomValues(buffer);}while(buffer[0]>=limit);
  return buffer[0]%seiten+1;
}
