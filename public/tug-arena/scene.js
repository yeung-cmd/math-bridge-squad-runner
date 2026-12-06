// Baked studio lighting keeps the enamel, chrome and glass legible on tablet GPUs.
export function createArena(canvas){
 const ctx=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const art={};
 for(const name of ['blue','orange','summit']){
  const img=new Image();img.onload=()=>{art[name]=img;dirty=true};img.src=new URL(name+'.webp',import.meta.url);
 }
 let goal=0,position=0,impulse=0,over=false,last=0,dirty=true;
 let backdrop=document.createElement('canvas'),oldWidth=0,oldHeight=0;
 function landscape(w,h){
  backdrop.width=canvas.width;backdrop.height=canvas.height;
  const g=backdrop.getContext('2d');g.scale(canvas.width/w,canvas.height/h);
  if(art.summit)g.drawImage(art.summit,0,0,w,h*.93);
  const horizon=h*.63;
  const floor=g.createLinearGradient(0,horizon,0,h);
  floor.addColorStop(0,'#717778');floor.addColorStop(.25,'#b3a18a');floor.addColorStop(1,'#584e46');
  g.fillStyle=floor;g.fillRect(0,horizon,w,h-horizon);
  for(let i=0;i<=16;i++){
   const x=(i-8)*w*.11;
   g.beginPath();g.moveTo(w/2+x*.52,horizon);g.lineTo(w/2+x*1.6,h);g.strokeStyle='#473e3a66';g.lineWidth=1.4;g.stroke();
  }
  for(let i=0;i<7;i++){
   const y=horizon+(h-horizon)*(i/7)**1.7;
   g.fillStyle='#e3ca9e88';g.fillRect(0,y,w,1);g.fillStyle='#4a464b55';g.fillRect(0,y+1,w,2);
  }
  // Brass safety rail and team pennants above the rear edge.
  for(let i=0;i<13;i++){
   const x=(i+.25)*w/12;g.fillStyle='#524a42';g.fillRect(x,horizon-h*.09,3,h*.09);
   if(i%2===0){g.beginPath();g.moveTo(x,horizon-h*.09);g.lineTo(x+w*.022,horizon-h*.075);g.lineTo(x,horizon-h*.04);g.fillStyle=i<6?'#167b95':'#bd5d39';g.fill()}
  }
  g.fillStyle='#e2c38a';g.fillRect(0,horizon-h*.031,w,2);
  for(let i=-3;i<=3;i++){g.fillStyle=i===0?'#fff3cc':'#d1a665';g.fillRect(w*(.50+i*.042)-2,h*.78,4,h*.085)}
 }
 function draw(now){
  requestAnimationFrame(draw);
  if(document.hidden||now-last<32)return;
  const dt=Math.min(.08,(now-last)/1000);last=now;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const ratio=Math.min(devicePixelRatio,2);
  if(dirty||w!==oldWidth||h!==oldHeight||canvas.width!==Math.round(w*ratio)){
   oldWidth=w;oldHeight=h;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);landscape(w,h);dirty=false;
  }
  const still=motion.matches,t=still?0:now/1000;
  impulse*=Math.exp(-dt*2.8);position=still?goal:position+(goal-position)*(1-Math.exp(-dt*5));
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h);
  ctx.save();const zoom=1+(still?0:impulse*.022);ctx.translate(w/2,h*.68);ctx.scale(zoom,zoom);ctx.translate(-w/2,-h*.68);
  ctx.drawImage(backdrop,0,0,w,h);
  const size=Math.min(h*.60,w*.154),height=size*340/300,ground=h*.805,shift=position*w*.042;
  const ropeY=ground-height*.415;
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=w*.5+side*w*(.12+i*.122)+shift;
   const shadow=ctx.createRadialGradient(x,ground,1,x,ground,size*.47);shadow.addColorStop(0,'#16171bb0');shadow.addColorStop(1,'#15151a00');
   ctx.save();ctx.translate(0,ground*.82);ctx.scale(1,.18);ctx.fillStyle=shadow;ctx.fillRect(x-size*.5,ground-size*.5,size,size);ctx.restore();
  }
  const left=w*.07+shift,right=w*.93+shift,thick=Math.max(3,size*.049);
  function ropePath(){ctx.beginPath();ctx.moveTo(left,ropeY);ctx.quadraticCurveTo(w/2+shift,ropeY+thick*1.7,right,ropeY)}
  ctx.lineCap='round';ropePath();ctx.strokeStyle='#513924';ctx.lineWidth=thick;ctx.stroke();
  ropePath();ctx.strokeStyle='#eac489';ctx.lineWidth=thick*.65;ctx.setLineDash([thick*.57,thick*.39]);ctx.stroke();ctx.setLineDash([]);
  for(const side of [-1,1])for(let i=2;i>=0;i--){
   const sprite=art[side<0?'blue':'orange'];if(!sprite)continue;
   const x=w*.5+side*w*(.12+i*.122)+shift,beat=Math.sin(t*3.3+i*.47);
   ctx.save();ctx.translate(x,ground);ctx.scale(-side,1);
   ctx.rotate(still?0:-(beat*.017+impulse*.067));ctx.scale(1,1+(still?0:beat*.008));ctx.drawImage(sprite,-size*.5,-height*.95,size,height);ctx.restore();
  }
  const knot=w*.5+shift,y=ropeY+thick*.85;
  ctx.save();ctx.translate(knot,y);ctx.rotate(.09*Math.sin(t*3));const ribbon=ctx.createLinearGradient(-thick,0,thick,0);
  ribbon.addColorStop(0,'#841b32');ribbon.addColorStop(.45,'#ff6b59');ribbon.addColorStop(1,'#b72c36');ctx.fillStyle=ribbon;
  ctx.beginPath();ctx.moveTo(-thick,-thick);ctx.lineTo(thick,-thick);ctx.lineTo(thick*1.6,thick*3.3);ctx.lineTo(0,thick*2.6);ctx.lineTo(-thick,thick*3.5);ctx.closePath();ctx.fill();ctx.restore();
  if(over&&!still)for(let i=0;i<45;i++){
   ctx.fillStyle=['#ffe7a5','#58d3d9','#ffac70'][i%3];ctx.save();ctx.translate(w*((i*.618)%1)+10*Math.sin(t+i),h*((t*.28+i*.417)%1));ctx.rotate(t+i);ctx.fillRect(-2,-3,4,7);ctx.restore();
  }
  ctx.restore();
 }
 requestAnimationFrame(draw);
 return (value,finished=false)=>{impulse=value!==goal?1:.22;goal=value;over=finished};
}
