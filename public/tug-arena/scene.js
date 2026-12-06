// A lightweight perspective renderer for the faceted alpine arena.
const TAU=Math.PI*2;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
function shade(hex,light){
 const rgb=[1,3,5].map(i=>clamp(Math.round(parseInt(hex.slice(i,i+2),16)*light),0,255));
 return 'rgb('+rgb.join(',')+')';
}
function surface(mesh,points,color){
 const [a,b,c]=points,u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]);
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const length=Math.hypot(...n)||1;
 mesh.push({points,color:shade(color,.78+.30*(n[1]*.88-n[0]*.38+n[2]*.28)/length)});
}
// Rings run clockwise as seen from above. Varying radii bevel the silhouettes.
function rings(mesh,x,z,levels,color,sides=10,angle=0){
 const rows=levels.map(([y,rx,rz,dx=0])=>Array.from({length:sides},(_,i)=>{
  const a=angle+TAU*i/sides;return [x+dx+Math.cos(a)*rx,y,z+Math.sin(a)*rz];
 }));
 for(let j=1;j<rows.length;j++)for(let i=0;i<sides;i++){
  const k=(i+1)%sides;
  surface(mesh,[rows[j-1][i],rows[j][i],rows[j][k],rows[j-1][k]],color);
 }
 surface(mesh,rows.at(-1).slice().reverse(),color);
}
function limb(mesh,a,b,r,color){
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
 const rows=[a,b].map(p=>Array.from({length:8},(_,i)=>{
  const c=Math.cos(i*TAU/8)*r;return [p[0]+dy/length*c,p[1]-dx/length*c,p[2]+Math.sin(i*TAU/8)*r];
 }));
 for(let i=0;i<8;i++){const k=(i+1)%8;surface(mesh,[rows[0][i],rows[1][i],rows[1][k],rows[0][k]],color)}
}
function terrain(){
 const m=[];
 for(let i=0;i<17;i++){
  const x=(i-8)*3.1,z=-7-(i%3)*2,h=.85+1.85*(.5+.5*Math.cos(i*13));
  rings(m,x,z,[[-2,4.6,3.8],[h*.58,2.1,1.8,.6],[h,.03,.03,.9]],'#7596aa',5,i);
  rings(m,x,z,[[h*.66,1.79,1.55,.66],[h+.04,.025,.025,.9]],'#eaf4ed',5,i);
 }
 for(let i=0;i<45;i++){
  const x=(i%23-11)*1.15,z=-3.3-(i%4)*.5,h=.65+(.5+.5*Math.sin(i*81))*1.25;
  rings(m,x,z,[[-.7,.56,.54],[h*.54,.04,.04]],'#356969',6,i);
  rings(m,x,z,[[h*.14,.47,.47],[h,.01,.01]],'#4c8279',6,i);
 }
 rings(m,0,0,[[-1.8,7.7,2.7],[-.55,9.4,3.3],[-.25,9.5,3.4]],'#415564',24);
 rings(m,0,0,[[-.28,9.5,3.4],[-.13,9.55,3.42]],'#e2aa5d',24);
 rings(m,0,0,[[-.13,9.5,3.4],[0,9.41,3.38]],'#9dbfa5',24);
 surface(m,[[-8,.008,-.8],[-8,.008,1.0],[8,.008,1],[8,.008,-.8]],'#d9b88b');
 for(let i=-3;i<=3;i++)surface(m,[[i*.67-.04,.016,-.8],[i*.67-.04,.016,1],[i*.67+.04,.016,1],[i*.67+.04,.016,-.8]],i===0?'#fff4cc':'#aa7954');
 // Lay the broad deck under the figures even when its front corners are nearer the lens.
 for(const f of m)if(f.points.every(p=>p[1]<=.02))f.layer=-1;
 for(let side of [-1,1])for(let i=0;i<3;i++){
  const x=side*(3+i*1.65),z=-2.1;
  rings(m,x,z,[[0,.048,.048],[2.4,.048,.048]],'#bea57d',6);
  surface(m,[[x,2.34,z],[x+.70,2.14,z+.08],[x,1.91,z]],side<0?'#46c6d5':'#ff9964');
 }return m;
}
function athlete(m,x,z,side,t,power,variant){
 const face=-side,team=side<0?'#27aac9':'#ec7947',shell='#f2dfb1',dark='#243c4b';
 const sway=Math.sin(t*2.8+variant)*.038, lean=side*(.18+sway+power*.14);
 const hip=x+lean, shoulder=hip+lean*.8,y=1.03+sway;
 // Shadow puddles, split stance and segmented ankle, knee and elbow armour.
 rings(m,x,z,[[.022,.60,.28]],'#858576',14);
 for(const leg of [-1,1]){
  const foot=x+leg*.36,knee=x+leg*.23+face*.10,depth=z+leg*.13;
  rings(m,foot,depth,[[.035,.26,.16],[.13,.28,.16],[.24,.18,.13]],dark);
  limb(m,[foot,.19,depth],[knee,.45,depth],.12,shell);
  limb(m,[knee,.45,depth],[hip,.72,z],.145,dark);
  rings(m,knee,depth,[[.38,.15,.14],[.5,.145,.14]],team);
 }
 rings(m,hip,z,[[.63,.28,.22],[.78,.34,.27],[y+.21,.42,.31,lean*.8],[y+.3,.31,.24,lean*.8]],team,12);
 rings(m,hip,z,[[.70,.34,.27],[.78,.35,.28]],dark,12);
 const hx=shoulder+face*.045;
 rings(m,hx,z,[[y+.27,.26,.22],[y+.36,.43,.34],[y+.67,.46,.36],[y+.81,.32,.27],[y+.85,.17,.18]],shell,14);
 rings(m,hx+face*.04,z+.035,[[y+.39,.43,.35],[y+.46,.46,.36],[y+.59,.46,.36],[y+.62,.44,.35]],dark,14);
 for(let eye of [-1,1])rings(m,hx+eye*.103+face*.085,z+.379,[[y+.46,.044,.024],[y+.54,.044,.024]],'#a6f6ec',8);
 rings(m,hx,z,[[y+.72,.41,.32],[y+.80,.34,.29],[y+.86,.21,.19]],team,14);
 for(const arm of [-1,1]){
  const depth=z+arm*.24,hand=x+face*(arm===1?.54:.78),elbow=shoulder+face*.22;
  limb(m,[shoulder,y+.14,depth],[elbow,.84+sway,depth],.14,team);
  limb(m,[elbow,.84+sway,depth],[hand,1.01,.28],.11,shell);
  rings(m,hand,.28,[[.89,.13,.13],[1,.16,.15],[1.12,.12,.12]],dark,9);
 }
}
export function createArena(canvas){
 const ctx=canvas.getContext('2d'),world=terrain(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let goal=0,pos=0,kick=0,over=false,last=0;
 function draw(time){
  requestAnimationFrame(draw);
  if(document.hidden||time-last<32)return;
  const dt=Math.min(.08,(time-last)/1000);last=time;
  pos+=(goal-pos)*(reduced.matches?1:1-Math.exp(-dt*5));kick*=Math.exp(-dt*2.8);
  const t=reduced.matches?0:time/1000,w=canvas.clientWidth,h=canvas.clientHeight;
  const dpr=Math.min(devicePixelRatio,1.6);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#739db6');sky.addColorStop(.66,'#ffdeaf');sky.addColorStop(1,'#648482');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  const sun=ctx.createRadialGradient(w*.76,h*.16,1,w*.76,h*.16,h*.46);sun.addColorStop(0,'#fff1c7');sun.addColorStop(.18,'#ffe9b4');sun.addColorStop(.21,'#ffddb2a0');sun.addColorStop(1,'#ffc79900');ctx.fillStyle=sun;ctx.fillRect(0,0,w,h);
  const m=[],zoom=Math.min(w/17,h/4.9)*(1+(reduced.matches?0:kick*.028));
  for(let s of [-1,1])for(let i=0;i<3;i++)athlete(m,s*(1.65+i*1.66)+pos*.62,-.01,s,t,kick,i);
  // Wrap three strands around the rope axis. The knot travels with the squads.
  const mid=pos*.62;
  for(let j=0;j<54;j++){
   const ax=mid-6+j*12/54,bx=ax+12/54;
   limb(m,[ax,1,.29],[bx,1,.29],.074,j%2?'#b88242':'#dbad66');
  }
  rings(m,mid,.30,[[.88,.12,.105],[1,.15,.12],[1.12,.10,.09]],'#d33843');
  surface(m,[[mid-.10,.95,.38],[mid+.10,.95,.38],[mid+.13,.58,.4],[mid-.025,.66,.4],[mid-.13,.58,.4]],'#e94b4f');
  if(over&&!reduced.matches)for(let i=0;i<48;i++){
   const x=(i*1.73)%14-7+.16*Math.sin(t+i),y=3.8-((t*.7+i*.81)%3.6),z=.6+(i%4)*.15;
   surface(m,[[x,y,z],[x+.085,y+.03,z],[x+.06,y+.12,z]],['#fff1a1','#63ded9','#ffa572'][i%3]);
  }
  const projected=world.concat(m).map(f=>{
   let depth=0;const points=f.points.map(([x,y,z])=>{
    const d=18-z*.944-y*.33;depth+=d;
    return [w*.5+(x-mid*.10)*zoom*18/d,h*.59-(y*.944-z*.33-.65)*zoom*18/d];
   });return {points,color:f.color,depth:depth/points.length-(f.layer||0)*2};
  }).sort((a,b)=>b.depth-a.depth);
  for(const f of projected){ctx.beginPath();f.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=f.color;ctx.fill()}
 }
 requestAnimationFrame(draw);return (position,finished=false)=>{kick=position!==goal?1:.25;goal=position;over=finished};
}
