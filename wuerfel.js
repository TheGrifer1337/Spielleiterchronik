'use strict';

const dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0);
const sub=(a,b)=>a.map((n,i)=>n-b[i]);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
function hull(vertices){
  const faces=[];
  for(let i=0;i<vertices.length;i++)for(let j=i+1;j<vertices.length;j++)for(let k=j+1;k<vertices.length;k++){
    const normal=cross(sub(vertices[j],vertices[i]),sub(vertices[k],vertices[i]));
    const signs=vertices.map(p=>dot(normal,sub(p,vertices[i])));
    if(signs.every(x=>x<=1e-8))faces.push([i,j,k]);
    else if(signs.every(x=>x>=-1e-8))faces.push([i,k,j]);
  }
  return faces;
}
const phi=(1+Math.sqrt(5))/2;
const ico=[-1,1].flatMap(s=>[-phi,phi].flatMap(t=>[[0,s,t],[t,0,s],[s,t,0]])).map(p=>p.map(v=>v/1.9));
const ten=[[0,0,1],[0,0,-1],...Array.from({length:5},(_,i)=>[Math.cos(i*2*Math.PI/5),Math.sin(i*2*Math.PI/5),0])];
const cube=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(p=>p.map(v=>v*.72));
const meshes={20:[ico,hull(ico)],10:[ten,hull(ten)],3:[cube,[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]]};
function animiere(canvas,typ,werte,accent){
  const obj=typ===100?werte.flatMap(n=>[n===100?'00':String(Math.floor(n/10)*10).padStart(2,'0'),String(n%10)]):werte.map(w=>typ===3?['−','0','+'][w+1]:String(w));
  const [vertices,faces]=meshes[typ===100?10:typ];
  const c=canvas.getContext('2d');
  const beginn=performance.now();
  const reduziert=matchMedia('(prefers-reduced-motion: reduce)').matches;
  return new Promise(resolve=>{
    function frame(now){
      const t=reduziert?1:Math.min(1,(now-beginn)/930);
      c.clearRect(0,0,canvas.width,canvas.height);
      const abstand=canvas.width/(obj.length+1);
      const radius=Math.min(93,abstand*.47);
      for(const [i,zahl] of obj.entries()){
        const x=abstand*(i+1);
        const y=143-Math.abs(Math.sin((t*3)*Math.PI))*54*(1-t);
        const a=(1-(1-t)**2)*Math.PI*(6+i)+.28;
        const b=(1-(1-t)**2)*Math.PI*(8+i)+.45;
        const points=vertices.map(([u,v,w])=>{
          const p=v*Math.cos(a)-w*Math.sin(a),q=v*Math.sin(a)+w*Math.cos(a);
          return [u*Math.cos(b)+q*Math.sin(b),p,-u*Math.sin(b)+q*Math.cos(b)];
        });
        c.fillStyle='#0005';c.beginPath();c.ellipse(x,226,radius*.70,9,0,0,Math.PI*2);c.fill();
        const sichtbar=faces.map(f=>f.map(j=>points[j])).filter(f=>cross(sub(f[1],f[0]),sub(f[2],f[0]))[2]>0);
        sichtbar.sort((p,q)=>p.flatMap(v=>v[2]).reduce((u,v)=>u+v,0)-q.flatMap(v=>v[2]).reduce((u,v)=>u+v,0));
        for(const f of sichtbar){
          c.beginPath();f.forEach(([u,v,z],j)=>{const s=radius*(3/(3-z*.48));j?c.lineTo(x+u*s,y+v*s):c.moveTo(x+u*s,y+v*s);});c.closePath();
          c.fillStyle=accent;c.fill();c.fillStyle='rgba(23,14,36,'+Math.max(.04,.52-cross(sub(f[1],f[0]),sub(f[2],f[0]))[2]*.24)+')';c.fill();
          c.strokeStyle='#fff8';c.lineWidth=1.3;c.stroke();
        }
        if(t===1){c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.min(48,radius*.68)+'px Georgia';c.lineWidth=5;c.strokeStyle='#181221';c.strokeText(zahl,x,y);c.fillStyle='#fff5dc';c.fillText(zahl,x,y);}
      }
      if(t<1)requestAnimationFrame(frame);else resolve();
    }
    requestAnimationFrame(frame);
  });
}
