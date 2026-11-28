'use strict';

// Display imported pages locally. PDF forms with no embedded fields can be filled by placing text.
async function statischesBlatt(root,base64,placements,changed,automatic=()=>[]){
  const pdfjs=await import('chronik://app/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc='chronik://app/pdf.worker.mjs';
  const data=Uint8Array.from(atob(base64),x=>x.charCodeAt(0));
  const document=await pdfjs.getDocument({data,isEvalSupported:false,useSystemFonts:true}).promise;
  let pageNo=1, viewport, renderTask, generation=0;
  const bar=text('div',undefined,'bar');
  const help=text('p','Text eingeben, dann die Position auf der PDF-Seite anklicken.','note');
  const dropdown=field(bar,'Seite','1',Array.from({length:document.numPages},(_,i)=>[String(i+1),'Seite '+(i+1)]),v=>{
    pageNo=Number(v);draw().catch(e=>help.textContent=e.message);
  });
  let entry='',size=11;
  const input=field(bar,'Text','', 'text',v=>entry=v,{maxLength:160});
  field(bar,'Schriftgröße (pt)',size,'number',(v,e)=>{if(e.validity.valid)size=v;},{min:5,max:24,step:1,required:true});
  const container=text('div',undefined,'pdf-preview');
  const preview=text('canvas');
  preview.setAttribute('aria-label','PDF-Vorschau');
  container.append(preview);
  const list=text('div');
  root.append(bar,help,container,list);
  function labels(){
    list.replaceChildren();
    for(const [i,p] of placements.entries()){
      if(p.page!==pageNo-1)continue;
      const b=button('Entfernen · '+p.text,()=>{placements.splice(i,1);changed();draw().catch(e=>help.textContent=e.message);});
      list.append(b);
    }
  }
  async function draw(){
    const ticket=++generation;
    if(renderTask){renderTask.cancel();try{await renderTask.promise;}catch{}}
    if(ticket!==generation)return;
    const page=await document.getPage(pageNo);
    if(ticket!==generation)return;
    viewport=page.getViewport({scale:1.35});
    preview.width=Math.ceil(viewport.width);preview.height=Math.ceil(viewport.height);
    const context=preview.getContext('2d');
    renderTask=page.render({canvasContext:context,viewport});
    try{await renderTask.promise;}catch(e){if(e.name==='RenderingCancelledException')return;throw e;}
    if(ticket!==generation)return;
    context.fillStyle='#12325d';
    for(const p of [...automatic(),...placements].filter(x=>x.page===pageNo-1)){
      const [x,y]=viewport.convertToViewportPoint(p.x,p.y);
      context.font=(p.size*1.35)+'px Arial';context.textAlign=p.center?'center':'left';
      if(p.width)context.fillText(p.text,x,y,p.width*1.35);else context.fillText(p.text,x,y);
    }
    labels();
  }
  preview.onclick=e=>{
    if(!entry.trim()||placements.length>=400||!viewport)return;
    const rect=preview.getBoundingClientRect();
    const [x,y]=viewport.convertToPdfPoint((e.clientX-rect.left)*preview.width/rect.width,(e.clientY-rect.top)*preview.height/rect.height);
    placements.push({page:pageNo-1,x,y,text:entry.trim(),size});
    changed();input.value='';entry='';
    draw().catch(e=>help.textContent=e.message);
  };
  dropdown.title='PDF-Seite auswählen';
  const redraw=()=>draw().catch(e=>help.textContent=e.message);
  await draw();
  return redraw;
}
