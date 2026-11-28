'use strict';
const p=id=>document.getElementById(id);
const create=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e;};
spieler.onData(m=>{
  const root=p('player'),title=p('player-title');
  root.replaceChildren();
  if(m.handout){
    title.textContent=m.handout.name;
    const content=create('p','player-handout');content.textContent=m.handout.text;root.append(content);return;
  }
  if(m.empty){title.textContent='Spieleransicht';root.textContent='Warte auf die Karte der Spielleitung.';return;}
  title.textContent=m.name;
  const wrap=create('div','board-wrap'),area=create('div','board');
  area.style.setProperty('--ratio',m.ratio);area.style.setProperty('--cols',m.cols);area.style.setProperty('--rows',m.rows);
  if(m.image){const img=create('img');img.src=m.image;img.alt='';area.append(img);}
  if(m.grid)area.append(create('div','grid'));
  for(const t of m.tokens){
    const token=create('span','token player-token'+(t.nsc?' nsc':''));
    token.textContent=t.name.slice(0,2).toUpperCase();token.style.setProperty('--token',t.farbe);
    token.style.left=((t.x+.5)*100/m.cols)+'%';token.style.top=((t.y+.5)*100/m.rows)+'%';area.append(token);
  }
  const canvas=create('canvas','map-fog');canvas.width=m.cols;canvas.height=m.rows;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#13131d';
  for(const [x,y] of m.nebelfelder)ctx.fillRect(x,y,1,1);
  area.append(canvas);wrap.append(area);root.append(wrap);
});
