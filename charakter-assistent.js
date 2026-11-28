'use strict';

const dndKlassen={
  kämpfer:{name:'Kämpfer',d:10,saves:[0,2],pick:2,skills:['Akrobatik','Athletik','Einsicht','Einschüchtern','Geschichte','Mit_Tieren_umgehen','Überlebenskunst','Überzeugen','Wahrnehmung'],
    pakete:[['Kettenrüstung und Nahkampf','Kettenrüstung, Großschwert, Flegel, 8 Wurfspeere, Gewölbeforscherausrüstung, 4 GM',()=>16],['Lederrüstung und Langbogen','Beschlagene Lederrüstung, Krummsäbel, Kurzschwert, Langbogen, 20 Pfeile, Köcher, Gewölbeforscherausrüstung, 11 GM',d=>12+d],['155 Goldmünzen','155 GM']]},
  schurke:{name:'Schurke',d:8,saves:[1,3],pick:4,skills:['Akrobatik','Athletik','Einsicht','Einschüchtern','Fingerfertigkeit','Heimlichkeit','Nachforschungen','Täuschung','Überzeugen','Wahrnehmung'],
    expertise:2,pakete:[['Diebesausrüstung','Lederrüstung, 2 Dolche, Kurzschwert, Kurzbogen, 20 Pfeile, Köcher, Diebeswerkzeug, Einbrecherausrüstung, 8 GM',d=>11+d],['100 Goldmünzen','100 GM']]},
  magier:{name:'Magier',d:6,saves:[3,4],pick:2,skills:['Arkane_Kunde','Einsicht','Geschichte','Heilkunde','Nachforschungen','Naturkunde','Religion'],zauber:3,
    pakete:[['Zauberbuch und Fokus','Zauberbuch, 2 Dolche, Kampfstab als arkaner Fokus, Robe, Gelehrtenausrüstung, 5 GM'],['55 Goldmünzen','55 GM']],
    tricks:['Licht','Magierhand','Kältestrahl','Feuerpfeil','Taschenspielerei','Kleine Illusion','Botschaft'],
    spells:['Magisches Geschoss','Schild','Magierüstung','Schlaf','Nebelwolke','Sprachen verstehen','Magie entdecken','Vertrauten finden']},
  kleriker:{name:'Kleriker',d:8,saves:[4,5],pick:2,skills:['Einsicht','Geschichte','Heilkunde','Religion','Überzeugen'],zauber:4,
    pakete:[['Kettenhemd und Schild','Kettenhemd, Schild, Streitkolben, heiliges Symbol, Priesterausrüstung, 7 GM',d=>15+Math.min(2,d)],['110 Goldmünzen','110 GM']],
    tricks:['Göttliche Führung','Heilige Flamme','Licht','Thaumaturgie','Verschonung der Toten','Widerstand'],
    spells:['Wunden heilen','Heilendes Wort','Segnen','Befehl','Schild des Glaubens','Lenkendes Geschoss','Schutz vor Gut und Böse']}
};

const dndHerkunft={
  akolyth:['Akolyth',[3,4,5],['Einsicht','Religion'],'Magieadept (Kleriker)','Kalligrafenwerkzeug'],
  kriminell:['Krimineller',[1,2,3],['Fingerfertigkeit','Heimlichkeit'],'Wachsam','Diebeswerkzeug'],
  gelehrt:['Gelehrter',[2,3,4],['Arkane_Kunde','Geschichte'],'Magieadept (Magier)','Kalligrafenwerkzeug'],
  soldat:['Soldat',[0,1,2],['Athletik','Einschüchtern'],'Wilder Angreifer','Spielset']
};
const dndSpezies=[
  ['Mensch','Mittelgroß',30],['Elf','Mittelgroß',30],['Zwerg','Mittelgroß',30],['Halbling','Klein',30],
  ['Gnom','Klein',30],['Drachenblütiger','Mittelgroß',30],['Goliath','Mittelgroß',35],['Ork','Mittelgroß',30],
  ['Tiefling','Mittelgroß',30],['Eigene Spezies','',null]
];
const sprachen5e=['Elfisch','Zwergisch','Gnomisch','Goblinisch','Halblingisch','Orkisch','Drakonisch','Riesisch','Gemeine Gebärdensprache'];

function startDndAssistent(a,c,finish){
  const d={name:'',spieler:'',email:'',klasse:'kämpfer',eigeneKlasse:'',trefferwuerfel:8,saves:[],h:'soldat',s:'Mensch',eigeneSpezies:'',size:'Mittelgroß',
    method:'reihe',basis:[15,14,13,12,10,8],boost:'21',plus:0,zweit:1,skills:[],expertise:[],languages:[],package:0,
    gear:'',tricks:[],spells:[],speciesSkill:'',notes:'',bgGold:false};
  const dlg=$('charakter-assistent'),body=$('assistent-inhalt'),form=$('assistent-form'),title=$('assistent-titel');
  dlg.returnValue='';
  let step=0;
  const steps=['Figur & Klasse','Herkunft','Attribute','Fertigkeiten','Ausrüstung & Zauber','Fertigstellen'];
  const names=Object.keys(systeme.dnd.skills);
  const klass=()=>dndKlassen[d.klasse];
  const bg=()=>dndHerkunft[d.h];
  const points=[0,1,2,3,4,5,7,9];
  const boosted=()=>d.basis.map((v,i)=>v+(d.boost==='111'?(bg()[1].includes(i)?1:0):i===d.plus?2:i===d.zweit?1:0));
  const scores=()=>boosted();
  const equipment=()=>[klass()?.pakete[d.package]?.[1],d.bgGold?'50 GM aus dem Hintergrund':'Ausrüstung des Hintergrunds nach SRD auswählen. Werkzeug: '+bg()[4],d.gear].filter(Boolean).join('\n');
  const basicSkillSet=()=>new Set([...bg()[2],...d.skills,...(d.s==='Mensch'&&d.speciesSkill?[d.speciesSkill]:[])]);
  const values=()=>{
    const attrs=scores(),k=klass(),dex=dndAttribut(attrs[1]),con=dndAttribut(attrs[2]);
    return {attrs,hp:Math.max(1,(k?.d||d.trefferwuerfel)+con),ac:k?.pakete[d.package]?.[2]?.(dex)??10+dex};
  };
  function validate(){
    if(step===0&&!d.name.trim())return 'Gib einen Charakternamen ein.';
    if(step===0&&!klass()&&(!d.eigeneKlasse.trim()||d.saves.length!==2))return 'Trage den Klassennamen ein und wähle zwei Rettungswürfe.';
    if(step===1&&(d.languages.length!==2||d.s==='Eigene Spezies'&&!d.eigeneSpezies.trim()))return 'Wähle zwei Sprachen und gib bei eigener Spezies einen Namen ein.';
    if(step===2){
      if(!d.basis.every(Number.isInteger))return 'Gib für jedes Attribut eine ganze Zahl ein.';
      if(d.method==='reihe'&&[...d.basis].sort((a,b)=>a-b).join()!=='8,10,12,13,14,15')return 'Verwende jeden Wert der Standardreihe genau einmal.';
      if(d.method==='kauf'&&(d.basis.some(v=>v<8||v>15)||d.basis.reduce((v,n)=>v+points[n-8],0)>27))return 'Punktekauf: 8 bis 15 je Attribut, maximal 27 Punkte.';
      if(d.method==='frei'&&d.basis.some(v=>v<1||v>18))return 'Manuelle Basiswerte müssen zwischen 1 und 18 liegen.';
      if(d.boost==='21'&&d.plus===d.zweit)return 'Verteile +2 und +1 auf unterschiedliche Attribute.';
    }
    if(step===3){
      if(d.skills.length!==(klass()?.pick??2))return 'Wähle die vorgegebene Anzahl an Klassenfertigkeiten.';
      if(d.s==='Mensch'&&(!d.speciesSkill||bg()[2].includes(d.speciesSkill)||d.skills.includes(d.speciesSkill)))return 'Wähle die zusätzliche Fertigkeit des Menschen.';
      if(klass()?.expertise&&d.expertise.length!==klass().expertise)return 'Wähle zwei geübte Fertigkeiten für Expertise.';
    }
    return '';
  }
  const toggles=(root,list,keys,kind,total,changed)=>{
    const group=fields(root);
    for(const n of list){
      const f=field(group,kind(n),keys.includes(n),'checkbox',(v,input)=>{
        if(v&&keys.length>=total){input.checked=false;return;}
        if(v)keys.push(n);else keys.splice(keys.indexOf(n),1);
        changed?.();
      });
      f.parentElement.classList.add('wizard-check');
    }
  };
  function render(){
    title.textContent=steps[step];
    $('assistent-schritte').textContent=steps.map((s,i)=>(i===step?'['+(i+1)+'. '+s+']':(i+1)+'. '+s)).join(' › ');
    $('assistent-zurueck').disabled=step===0;
    $('assistent-weiter').textContent=step===5?'Figur erstellen':'Weiter';
    $('assistent-fehler').textContent='';
    body.replaceChildren();
    const f=fields(body),k=klass();
    if(step===0){
      field(f,'Charaktername',d.name,'text',v=>d.name=v,{maxLength:80,required:true});
      field(f,'Spielername',d.spieler,'text',v=>d.spieler=v,{maxLength:80});
      field(f,'E-Mail (optional)',d.email,'email',v=>d.email=v,{maxLength:150});
      field(f,'Klasse',d.klasse,[...Object.entries(dndKlassen).map(([k,x])=>[k,x.name]),['eigen','Eigene Klasse']],v=>{
        d.klasse=v;d.skills=[];d.expertise=[];d.package=0;d.tricks=[];d.spells=[];render();
      });
      if(!k){
        field(f,'Klassenname',d.eigeneKlasse,'text',v=>d.eigeneKlasse=v,{maxLength:70,required:true});
        field(f,'Trefferwürfel',String(d.trefferwuerfel),[6,8,10,12].map(i=>[String(i),'W'+i]),v=>d.trefferwuerfel=Number(v));
        body.append(text('p','Wähle zwei geübte Rettungswürfe.'));
        toggles(body,attribute.map((_,i)=>i),d.saves,i=>attribute[i],2);
      }
      body.append(text('p','D&D 5e · Startfigur auf Stufe 1 · 2024-Grundregeln','note'));
    }
    if(step===1){
      field(f,'Hintergrund',d.h,Object.entries(dndHerkunft).map(([v,x])=>[v,x[0]]),v=>{
        d.h=v;d.plus=bg()[1][0];d.zweit=bg()[1][1];d.skills=[];d.expertise=[];d.speciesSkill='';render();
      });
      field(f,'Spezies',d.s,dndSpezies.map(x=>[x[0],x[0]]),v=>{d.s=v;d.speciesSkill='';d.expertise=[];render();});
      if(d.s==='Eigene Spezies')field(f,'Name der Spezies',d.eigeneSpezies,'text',v=>d.eigeneSpezies=v,{maxLength:70,required:true});
      if(d.s==='Mensch')field(f,'Größe',d.size,[['Mittelgroß','Mittelgroß'],['Klein','Klein']],v=>d.size=v);
      body.append(text('p','Herkunftstalent: '+bg()[3]+' · Geübt: '+bg()[2].map(labelSkill).join(', ')));
      body.append(text('h3','Zwei zusätzliche Sprachen'));
      toggles(body,sprachen5e,d.languages,x=>x,2);
    }
    if(step===2){
      field(f,'Methode',d.method,[['reihe','Standardreihe'],['kauf','27-Punkte-Kauf'],['frei','Manuelle Basiswerte']],v=>{
        d.method=v;d.basis=v==='kauf'?[8,8,8,8,8,8]:[15,14,13,12,10,8];render();
      });
      field(f,'Herkunftsboni',d.boost,[['21','+2 und +1'],['111','Dreimal +1']],v=>{d.boost=v;render();});
      if(d.boost==='21'){
        const o=bg()[1].map(i=>[String(i),attribute[i]]);
        field(f,'+2 auf',String(d.plus),o,v=>{d.plus=Number(v);summary();});
        field(f,'+1 auf',String(d.zweit),o,v=>{d.zweit=Number(v);summary();});
      }
      const row=fields(body), resultat=text('p',undefined,'note');
      function summary(){
        resultat.textContent=scores().map((n,i)=>attribute[i]+' '+n).join(' · ')+(d.method==='kauf'?' · '+d.basis.reduce((s,n)=>s+(points[n-8]??0),0)+' / 27 Punkte':'');
      }
      attribute.forEach((n,i)=>field(row,n,d.basis[i],d.method==='reihe'?[15,14,13,12,10,8].map(n=>[String(n),String(n)]):'number',v=>{d.basis[i]=Number(v);summary();},
        d.method==='reihe'?{}:{required:true,min:d.method==='kauf'?8:1,max:d.method==='kauf'?15:18,step:1}));
      body.append(resultat);summary();
    }
    if(step===3){
      const choices=(k?.skills||names).filter(n=>!bg()[2].includes(n));
      body.append(text('h3',(k?.pick??2)+' Klassenfertigkeiten'));
      toggles(body,choices,d.skills,labelSkill,k?.pick??2,()=>{d.expertise=d.expertise.filter(x=>basicSkillSet().has(x));render();});
      if(d.s==='Mensch')field(fields(body),'Zusätzliche Fertigkeit',[...basicSkillSet()].includes(d.speciesSkill)?d.speciesSkill:'',[
        ['','Auswählen'],...names.filter(n=>!bg()[2].includes(n)&&!d.skills.includes(n)).map(n=>[n,labelSkill(n)])
      ],v=>{d.speciesSkill=v;d.expertise=d.expertise.filter(x=>basicSkillSet().has(x));render();});
      if(k?.expertise){
        body.append(text('h3','Zwei Expertisen'));
        toggles(body,[...basicSkillSet()],d.expertise,labelSkill,2);
      }
    }
    if(step===4){
      if(k)field(f,'Klassenpaket',String(d.package),k.pakete.map(([label],i)=>[String(i),label]),v=>{d.package=Number(v);render();});
      field(f,'50 GM anstelle der Hintergrundausrüstung',d.bgGold,'checkbox',v=>d.bgGold=v);
      field(f,'Weitere Ausrüstung, Merkmale und Entscheidungen',d.gear,'textarea',v=>d.gear=v,{maxLength:3500});
      if(k)body.append(text('p',k.pakete[d.package][1],'note'));
      if(k?.zauber){
        body.append(text('h3','Zaubertricks (bis zu 3)'),text('p','Startauswahl aus dem SRD. Weitere Zauber kannst du nach dem Erstellen ergänzen.','note'));
        toggles(body,k.tricks,d.tricks,x=>x,3);
        body.append(text('h3','Zauber des 1. Grades'));
        toggles(body,k.spells,d.spells,x=>x,d.klasse==='magier'?6:4);
      }
    }
    if(step===5){
      const v=values();
      body.append(text('h3',d.name+' · '+(k?.name||d.eigeneKlasse)+' Stufe 1'),text('p',bg()[0]+' · '+(d.s==='Eigene Spezies'?d.eigeneSpezies:d.s)),
        text('p',v.hp+' TP · RK '+v.ac+' · Initiative '+signed(dndAttribut(v.attrs[1]))+' · Übungsbonus +2'),
        text('p',v.attrs.map((n,i)=>attribute[i]+' '+n).join(' · ')),
        text('p','Geübt: '+[...basicSkillSet()].map(labelSkill).join(', ')));
      field(f,'Geschichte und Persönlichkeit',d.notes,'textarea',v=>d.notes=v,{maxLength:6000});
    }
  }
  $('assistent-zurueck').onclick=()=>{step=Math.max(0,step-1);render();};
  $('assistent-abbrechen').onclick=()=>dlg.close();
  form.onsubmit=e=>{
    e.preventDefault();
    const problem=validate();
    if(problem){$('assistent-fehler').textContent=problem;return;}
    if(step<5){step++;render();return;}
    const v=values(),k=klass(),s=dndSpezies.find(x=>x[0]===d.s);
    Object.assign(a,{name:d.name.trim(),spieler:d.spieler,email:d.email,klass:k?.name||d.eigeneKlasse,level:1,
      secondary:d.s==='Eigene Spezies'?d.eigeneSpezies:d.s,attrs:v.attrs,hp:v.hp,hpmax:v.hp,ac:v.ac,background:d.notes});
    const p=dndDaten(a);
    Object.assign(p,{herkunft:bg()[0],groesse:d.s==='Mensch'?d.size:s[1],speed:s[2],
      sprache:['Gemeinsprache',...d.languages].join(', '),ausruestung:equipment(),
      retter:Object.fromEntries((k?.saves||d.saves).map(i=>[i,true])),
      geuebt:Object.fromEntries([...basicSkillSet()].map(n=>[n,d.expertise.includes(n)?2:1])),
      zauberattr:k?.zauber!==undefined?String(k.zauber):'',
      zauber:[...d.tricks.map(n=>({grad:0,name:n})),...d.spells.map(n=>({grad:1,name:n}))],
      merkmale:['Herkunftstalent: '+bg()[3],'Werkzeugübung: '+bg()[4],d.s==='Mensch'?'Weiteres Herkunftstalent nach Wahl ergänzen.':''].filter(Boolean).join('\n')});
    dlg.close();finish(a,c);
  };
  render();dlg.showModal();
}
