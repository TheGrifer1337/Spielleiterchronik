'use strict';

const attribute=['Stärke','Geschicklichkeit','Konstitution','Intelligenz','Weisheit','Charisma'];
const systeme={
  dnd:{name:'D&D 5e',accent:'#d9ac70',attrs:attribute,dice:20,kind:'d20',klass:'Klasse',secondary:'Volk / Spezies',level:'Stufe',defense:'Rüstungsklasse',
    skills:{Akrobatik:1,Arkane_Kunde:3,Athletik:0,Auftreten:5,Einsicht:4,Einschüchtern:5,Fingerfertigkeit:1,Geschichte:3,Heilkunde:4,Heimlichkeit:1,Mit_Tieren_umgehen:4,Nachforschungen:3,Naturkunde:3,Religion:3,Täuschung:5,Überlebenskunst:4,Überzeugen:5,Wahrnehmung:4},official:true},
  pf:{name:'Pathfinder 2e',accent:'#e99881',attrs:attribute,dice:20,kind:'pf',klass:'Klasse',secondary:'Abstammung',level:'Stufe',defense:'Rüstungsklasse',
    skills:{Akrobatik:1,Arkanes:3,Athletik:0,Darbietung:5,Diplomatie:5,Diebeskunst:1,Einschüchtern:5,Gesellschaft:3,Handwerkskunst:3,Heilkunde:4,Heimlichkeit:1,Kunde:3,Natur:4,Okkultismus:3,Religion:4,Täuschung:5,Überlebenskunst:4,Wahrnehmung:4},official:true},
  coc:{name:'Call of Cthulhu 7',accent:'#8fc0ad',attrs:['Stärke','Konstitution','Größe','Geschicklichkeit','Erscheinung','Intelligenz','Macht','Bildung'],dice:100,kind:'coc',klass:'Beruf',secondary:'Herkunft',level:'Alter',defense:'Stabilität',
    skills:{Bibliotheksnutzung:20,Charme:15,Erste_Hilfe:30,Horchen:20,Klettern:20,Mechanische_Reparatur:10,Nahkampf:25,Psychologie:10,Schusswaffen:20,Tarnen:20,Überreden:5,Verborgenes_Erkennen:25},official:true},
  fate:{name:'Fate Core',official:true,accent:'#91c0e8',attrs:[],dice:3,kind:'fate',klass:'Konzept',secondary:'Dilemma',level:'Erholung',defense:'Fate-Punkte',
    skills:{Athletik:0,Charisma:0,Diebeskunst:0,Empathie:0,Fahren:0,Heimlichkeit:0,Kämpfen:0,Kontakte:0,Kraft:0,Ressourcen:0,Schießen:0,Täuschung:0,Wahrnehmung:0,Wille:0,Wissen:0}},
  frei:{name:'Eigenes System',accent:'#c9a7e6',attrs:[],dice:20,kind:'d20',klass:'Rolle',secondary:'Herkunft',level:'Rang',defense:'Abwehr',skills:{Probe:0}}
};
function würfle(s,skill,ziel,bonus,modus,rng){
  const w=n=>Math.floor(rng()*n)+1;
  const count=s.kind==='fate'?4:modus==='normal'?1:2;
  const einzeln=Array.from({length:count},()=>w(s.dice)-(s.kind==='fate'?2:0));
  const wählen=modus==='besser'?(s.kind==='coc'?Math.min:Math.max):(s.kind==='coc'?Math.max:Math.min);
  const roh=s.kind==='fate'?einzeln.reduce((a,b)=>a+b,0):count===1?einzeln[0]:wählen(...einzeln);
  const total=roh+bonus;
  let grad;
  if(s.kind==='pf'){
    let n=total>=ziel+10?3:total>=ziel?2:total<=ziel-10?0:1;
    n=Math.max(0,Math.min(3,n+(roh===20?1:roh===1?-1:0)));
    grad=['Kritischer Fehlschlag','Fehlschlag','Erfolg','Kritischer Erfolg'][n];
  }else if(s.kind==='coc'){
    grad=roh===1?'Kritischer Erfolg':roh>= (skill<50?96:100)?'Patzer':roh<=Math.floor(skill/5)?'Extremer Erfolg':roh<=Math.floor(skill/2)?'Schwieriger Erfolg':roh<=skill?'Erfolg':'Fehlschlag';
  }else if(s.kind==='fate'){
    grad=total>=ziel+3?'Voller Erfolg':total>ziel?'Erfolg':total===ziel?'Gleichstand':'Fehlschlag';
  }else grad=total>=ziel?'Erfolg':'Fehlschlag';
  return {einzeln,roh,total,grad};
}
if(typeof module!=='undefined')module.exports={systeme,würfle};
