'use strict';

const dndAttribut = wert => Math.floor((Number(wert ?? 10) - 10) / 2);
const dndUebung = stufe => 2 + Math.floor((Math.min(20, Math.max(1, stufe || 1)) - 1) / 4);
function dndDaten(a) {
  return a.dnd ??= {unterklasse:'',herkunft:'',ep:null,temp:null,initiative:null,speed:null,groesse:'',sprache:'',
    zauberattr:'',retter:{},geuebt:{},ausruestung:'',merkmale:''};
}

function dndPlacements(a, skill) {
  const f=dndDaten(a), out=[];
  function put(x,y,value,{page=0,size=10,width=0,center=false}={}) {
    if(value===null || value===undefined || value==='')return;
    out.push({x,y,text:String(value),page,size,width,center});
  }
  const small={center:true,width:36};
  const sign=n=>n>=0?'+'+n:String(n);
  const mods=Array.from({length:6},(_,i)=>dndAttribut(a.attrs[i]));
  const uebung=dndUebung(a.level);
  put(25,750,a.name,{width:249,size:12});
  put(25,727,f.herkunft,{width:115});
  put(149,727,a.klass,{width:106});
  put(276,735,a.level,small);
  put(25,706,a.secondary,{width:115});
  put(149,706,f.unterklasse,{width:106});
  put(276,708,f.ep,small);
  put(339,719,a.ac,small);
  put(402,715,a.hp,{...small,width:28});
  put(459,705,a.hpmax,{...small,width:28});
  put(459,726,f.temp,{...small,width:28});
  put(58,620,sign(uebung),small);
  put(263,624,sign(f.initiative??mods[1]),small);
  put(355,624,f.speed,small);
  put(451,624,f.groesse,{...small,width:63});
  put(546,624,10+skill('Wahrnehmung'),small);
  const attrs=[
    [44,73,543,34,505],[44,73,425,34,388],[44,73,278,34,242],
    [151,179,620,141,583],[151,179,446,141,409],[151,179,272,141,235]
  ];
  attrs.forEach(([x,j,y,rx,ry],i)=>{
    put(x,y,sign(mods[i]),{...small,width:25,size:12});
    put(j,y,a.attrs[i],{...small,width:19,size:10});
    if(f.retter[i])put(rx===34?21:128,ry,'•',{...small,width:8,size:7});
    put(rx,ry,sign(mods[i]+(f.retter[i]?uebung:0)),{...small,width:20,size:8.5});
  });
  for(const [name,x,y] of [
    ['Athletik',34,485],['Akrobatik',34,367],['Fingerfertigkeit',34,353],['Heimlichkeit',34,339],
    ['Arkane_Kunde',141,562],['Geschichte',141,548],['Nachforschungen',141,534],['Naturkunde',141,520],['Religion',141,506],
    ['Heilkunde',141,388],['Mit_Tieren_umgehen',141,374],['Einsicht',141,360],['Überlebenskunst',141,346],['Wahrnehmung',141,332],
    ['Auftreten',141,214],['Einschüchtern',141,200],['Täuschung',141,186],['Überzeugen',141,172]
  ]){
    if(f.geuebt?.[name])put(x===34?21:128,y,'•',{...small,width:8,size:7});
    put(x,y,sign(skill(name)),{...small,width:20,size:8.5});
  }

  const prose=(page,x,y,w,max,body)=>{
    for(const para of String(body||'').trim().split('\n')){
      const lines=para.match(new RegExp('.{1,'+Math.floor(w/4.6)+'}(?:\\s+|$)|.{1,'+Math.floor(w/4.6)+'}','g'))||[''];
      for(const line of lines){if(max--<=0)return;put(x,y,line.trim(),{page,width:w,size:8.4});y-=11;}
    }
  };
  prose(0,230,410,350,16,f.merkmale);
  prose(1,413,619,164,10,a.background);
  prose(1,413,423,164,3,f.sprache);
  prose(1,413,350,164,14,f.ausruestung||a.notizen);
  [...(f.zauber||[])].sort((a,b)=>a.grad-b.grad).slice(0,29).forEach(({grad,name},i)=>{
    const y=585.5-i*19.45;
    put(27,y,grad===0?'0':grad,{page:1,center:true,width:16,size:8.5});
    put(44,y,name,{page:1,width:106,size:8.5});
  });
  if(f.zauberattr!==''){
    const i=Number(f.zauberattr);
    put(25,746,attribute[i],{page:1,width:116});
    put(35,711,sign(mods[i]),{page:1,center:true,width:26});
    put(35,684,8+uebung+mods[i],{page:1,center:true,width:26});
    put(35,656,sign(uebung+mods[i]),{page:1,center:true,width:26});
  }
  return out;
}
if(typeof module!=='undefined')module.exports={dndAttribut,dndUebung,dndPlacements};
