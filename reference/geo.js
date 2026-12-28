const H=terrain.matrix,ny=H.length-1,nx=H[0].length-1,rad=Math.PI/180;
function sample(x,y,level){
 const z=H[y][x];
 return {x,y,z,depth:Math.max(0,level-z),state:z<level?'淹没':z===level?'齐平':'露出'};
}
function projection(w,h,{yaw,pitch,zoom}){
 const a=yaw*rad,b=pitch*rad,C=Math.cos(a),S=Math.sin(a),s=Math.sin(b),c=Math.cos(b);
 const unit=Math.min(w/42,h/36)*zoom,k=terrain.exaggeration/terrain.dx;
 function map(x,y,z){
  const X=x-nx/2,Y=y-ny/2,D=S*X+C*Y,Z=k*(z-9);
  return [w/2+unit*(C*X-S*Y),h*.52+unit*(s*D-c*Z),c*D+s*Z,z,x,y];
 }
 return {map,unit};
}
function mesh(map,level){
 const triangles=[];
 function add(a,b,c,kind){
  const light=kind==='land'?Math.min(1.13,Math.max(.68,.97+((b[3]-a[3])*(c[5]-a[5])-(c[3]-a[3])*(b[5]-a[5]))*.058+((b[4]-a[4])*(c[3]-a[3])-(c[4]-a[4])*(b[3]-a[3]))*.033)):1;
  triangles.push({a,b,c,kind,light,d:(a[2]+b[2]+c[2])/3});
 }
 function face(...points){
  add(...points,'land');
  if(points.some(v=>v[3]<level)){
   // Keep the original per-vertex elevation for the linear wet/dry mask.
   add(...points.map(v=>{let p=map(v[4],v[5],level);p[3]=v[3];return p}),'water');
  }
 }
 function wall(a,b){
  let l=map(a[4],a[5],-2),r=map(b[4],b[5],-2);
  add(a,b,r,'wall');add(a,r,l,'wall');
  // Close the water volume at the border, clipping each edge at its exact shoreline.
  if(Math.min(a[3],b[3])>=level)return;
  const cut=(p,q)=>{
   if(p[3]<=level)return p;
   const t=(level-p[3])/(q[3]-p[3]);
   return map(p[4]+t*(q[4]-p[4]),p[5]+t*(q[5]-p[5]),level);
  };
  const left=cut(a,b),right=cut(b,a);
  const topL=map(left[4],left[5],level),topR=map(right[4],right[5],level);
  add(left,right,topR,'bank');add(left,topR,topL,'bank');
 }
 const pts=H.map((row,y)=>row.map((z,x)=>map(x,y,z)));
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  let a=pts[y][x],b=pts[y][x+1],c=pts[y+1][x+1],d=pts[y+1][x];
  face(a,b,c);face(a,c,d);
  if(!x)wall(a,d);if(!y)wall(a,b);if(x===nx-1)wall(b,c);if(y===ny-1)wall(d,c);
 }
 return triangles.sort((a,b)=>a.d-b.d);
}
// Pixel at (x+.5,y+.5). Depth is linear in screen coordinates under orthographic projection.
function raster(w,h,triangles,level,paint){
 const depth=new Float64Array(w*h).fill(-Infinity),ids=new Int16Array(w*h).fill(-1);
 for(const {a,b,c,kind,light} of triangles){
  const l=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),r=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
  const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-by*cx;
  if(Math.abs(det)<1e-9)continue;
  for(let y=top;y<=bottom;y++)for(let x=l;x<=r;x++){
   const dx=x+.5-a[0],dy=y+.5-a[1],u=(dx*cy-dy*cx)/det,v=(dy*bx-dx*by)/det,t=1-u-v;
   if(t< -1e-8||u< -1e-8||v< -1e-8)continue;
   const i=y*w+x,d=t*a[2]+u*b[2]+v*c[2];
   if(d<depth[i])continue;
   const z=t*a[3]+u*b[3]+v*c[3];
   if(kind==='water'&&z>=level-1e-9)continue;
   const X=t*a[4]+u*b[4]+v*c[4],Y=t*a[5]+u*b[5]+v*c[5];
   ids[i]=(kind==='wall'||kind==='bank')?-1:Math.round(Y)*(nx+1)+Math.round(X);
   depth[i]=d;paint(i,z,kind,light,X,Y);
  }
 }
 return ids;
}
