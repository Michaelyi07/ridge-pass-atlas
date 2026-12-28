const $=id=>document.getElementById(id),canvas=$('map'),ctx=canvas.getContext('2d');
const layer=document.createElement('canvas'),pixels=layer.getContext('2d');
const rgb=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16));
const palette=terrain.bands.map(([z,hex])=>[z,rgb(hex)]),water=rgb(terrain.water);
let cam={...terrain.camera},level=terrain.level,chosen=terrain.camps[0],ids,markers=[],pending=0;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const at=p=>sample(p.x,p.y,level);
function node(tag,text='',cls=''){
 const el=document.createElement(tag);el.textContent=text;el.className=cls;return el
}
function badge(a){const el=node('em',a.state);el.dataset.state=a.state;return el}
for(const [n,c] of terrain.bands){
 const band=node('div',n);band.style.borderColor=c;$('bands').append(band)
}
for(const s of terrain.camps){
 const btn=node('button','','site');btn.id='camp'+s.key;$('list').append(btn)
}
terrain.camps.forEach(s=>$('camp'+s.key).onclick=()=>{chosen=s;render()});
function sidebar(){
 $('meter').textContent=level+' m';$('level').value=level;
 for(const [id,val] of [['dry',0],['five',5],['high',10]])$(id).setAttribute('aria-pressed',level===val);
 let total=0;
 for(const site of terrain.camps){
  const a=at(site),btn=$('camp'+site.key);
  if(a.depth>0)total++;
  btn.setAttribute('aria-pressed',site.key===chosen.key);
  const info=node('div');
  info.append(node('b',site.name),node('span','高程 '+a.z+' m　水深 '+a.depth+' m'));
  btn.replaceChildren(node('b',site.key,'pin'),info,badge(a));
 }
 $('count').textContent=total+' / '+terrain.camps.length+' 淹没';
 const a=at(chosen);
 const row=node('div','','row'),metrics=node('div','','metrics');
 row.append(node('h2',chosen.name||'地形取样'),badge(a));
 for(const [k,v] of [['格点 X, Y',a.x+', '+a.y],['高程',a.z+' m'],['水深',a.depth+' m']]){
  const el=node('div');el.append(node('b',v),node('span',k));metrics.append(el)
 }
 $('inspect').replaceChildren(row,metrics);
}
function compass(w){
 const north=Math.atan2(Math.sin(cam.yaw*rad),Math.cos(cam.yaw*rad)*Math.sin(cam.pitch*rad));
 ctx.save();ctx.translate(w-46,52);
 ctx.fillStyle='#fffef8e0';ctx.beginPath();ctx.arc(0,0,32,0,7);ctx.fill();ctx.rotate(north);
 ctx.fillStyle='#be4a25';ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(7,3);ctx.lineTo(0,0);ctx.lineTo(-7,3);ctx.fill();
 ctx.fillStyle='#285343';ctx.beginPath();ctx.moveTo(0,17);ctx.lineTo(6,4);ctx.lineTo(0,1);ctx.lineTo(-6,4);ctx.fill();
 ctx.translate(0,-25);ctx.rotate(-north);ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText('N',0,4);ctx.restore()
}
function render(){
 cancelAnimationFrame(pending);pending=0;
 const w=canvas.width=canvas.clientWidth,h=canvas.height=canvas.clientHeight;
 if(w<1||h<1)return;
 layer.width=w;layer.height=h;
 const {map,unit}=projection(w,h,cam),image=pixels.createImageData(w,h),buf=image.data;
 function paint(i,z,kind,light,X,Y){
  let color;
  if(kind==='wall'){
   color=[93,86,61];light=.8+.22*Math.cos(z*1.5);
  }else if(kind==='bank'){
   color=[33,112,146];light=1-.014*(level-z);
  }else if(kind==='water'){
   color=water;light=1-.022*Math.min(level-z,13)+.035*Math.sin(7*Y+Math.sin(X*3));
   if(level-z<.14)color=[152,222,224];
  }else{
   let j=0;while(j+1<palette.length&&palette[j+1][0]<=z+1e-9)j++;
   color=palette[j][1];
   if(z%2<.075&&z%1>1e-8)light*=.80;
   if(Math.abs(X-Math.round(X))<.018||Math.abs(Y-Math.round(Y))<.018)light*=.93;
  }
  const k=i*4;buf[k]=color[0]*light;buf[k+1]=color[1]*light;buf[k+2]=color[2]*light;buf[k+3]=255;
 }
 ids=raster(w,h,mesh(map,level),level,paint);pixels.putImageData(image,0,0);
 ctx.save();ctx.shadowBlur=16;ctx.shadowOffsetY=12;ctx.shadowColor='#1d332a45';ctx.drawImage(layer,0,0);ctx.restore();
 markers=[];
 const anchors=terrain.camps.map(t=>map(t.x,t.y,Math.max(level,at(t).z)));
 for(const s of [...terrain.camps,...(chosen.key?[]:[chosen])]){
  const a=at(s),[x,y]=map(a.x,a.y,Math.max(level,a.z));
  const active=s===chosen,col=a.depth?'#b54319':a.state==='齐平'?'#946009':'#194d41';
  ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,active?7:4,0,7);ctx.fillStyle=col;ctx.fill();ctx.stroke();
  if(!s.key)continue;
  const r=active?16:13;
  // Place labels away from every station anchor, the compass and view buttons.
  let X=clamp(x,20,w-20),Y=clamp(y-36,20,h-20);
  outer:for(const length of [36,54,76,106,140])for(const k of [0,1,-1,2,-2,3,-3,4]){
   const u=clamp(x+length*Math.sin(k*Math.PI/4),20,w-20);
   const v=clamp(y-length*Math.cos(k*Math.PI/4),24,h-60);
   if((u>w-78&&v>h-200)||(u<158&&v<95)||Math.hypot(w-46-u,52-v)<51)continue;
   if(anchors.some(([i,j])=>Math.hypot(u-i,v-j)<26))continue;
   if(markers.some(old=>Math.hypot(u-old.X,v-old.Y)<38))continue;
   X=u;Y=v;break outer;
  }
  markers.push({X,Y,s,x,y,r,col});
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
 }
 for(const {X,Y,r,col,s} of markers){
  ctx.beginPath();ctx.arc(X,Y,r,0,7);ctx.fillStyle=col;ctx.fill();ctx.stroke();
  ctx.fillStyle='white';ctx.font='bold 15px system-ui';ctx.textAlign='center';ctx.fillText(s.key,X,Y+5);
 }
 compass(w);
 $('cam').textContent='转角 '+Math.round(cam.yaw)+'°　俯角 '+Math.round(cam.pitch)+'°　'+cam.zoom.toFixed(2)+'×';
 const steps=unit<12?10:5;
 $('scale').style.width=steps*unit+'px';$('scale').textContent=steps*terrain.dx+' m';
 sidebar();
}
function schedule(){if(!pending)pending=requestAnimationFrame(render)}
function zoom(f){cam.zoom=clamp(cam.zoom*f,.65,1.8);schedule()}
function waterAt(v){level=+v;schedule()}
$('level').oninput=e=>waterAt(e.target.value);
$('dry').onclick=()=>waterAt(0);$('five').onclick=()=>waterAt(5);$('high').onclick=()=>waterAt(10);
$('plus').onclick=()=>zoom(1.15);$('minus').onclick=()=>zoom(1/1.15);
$('home').onclick=()=>{cam={...terrain.camera};schedule()};
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.1:1/1.1)},{passive:false});
let drag;
canvas.onpointerdown=e=>{
 if(!e.isPrimary)return;
 canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,...cam,moved:false}
};
canvas.onpointermove=e=>{
 if(!drag||!e.isPrimary)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(dx,dy)>4)drag.moved=true;
 if(drag.moved){
  cam.yaw=((drag.yaw+dx*.45)%360+540)%360-180;cam.pitch=clamp(drag.pitch-dy*.35,20,78);schedule();
 }
};
canvas.onpointercancel=()=>drag=null;
canvas.onpointerup=e=>{
 if(!drag||!e.isPrimary)return;
 const click=!drag.moved;drag=null;
 if(!click)return;
 const x=Math.floor(e.offsetX),y=Math.floor(e.offsetY),id=ids[y*canvas.width+x];
 const marker=markers.findLast(m=>Math.hypot(m.X-x,m.Y-y)<18)
  ||markers.findLast(m=>Math.hypot(m.x-x,m.y-y)<7);
 if(marker)chosen=marker.s;
 else if(id>=0){
  const u=id%(nx+1),v=Math.floor(id/(nx+1));
  chosen=terrain.camps.find(s=>s.x===u&&s.y===v)||{x:u,y:v};
 }
 schedule();
};
new ResizeObserver(schedule).observe(canvas);render();
