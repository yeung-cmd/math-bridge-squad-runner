/* Night journey uses the same renderer and animated princess as the siege. */
function createRoyalEscort({renderer,princess,range,reduced,active,finish}){
 const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(46,1,.1,170);
 world.background=new THREE.Color(0x142342);world.fog=new THREE.FogExp2(0x233759,.014);
 world.add(new THREE.HemisphereLight(0x94baff,0x48395c,.63));
 const moonlight=new THREE.DirectionalLight(0xa1ccff,.88);moonlight.position.set(-8,18,-10);world.add(moonlight);
 const assets=new Set(),materials=new Map();
 function mesh(geometry,color,x,y,z,glow=false){
  const key=color+':'+glow;
  if(!materials.has(key)){
   const tint=new THREE.Color(color).convertSRGBToLinear();
   materials.set(key,glow?new THREE.MeshBasicMaterial({color:tint,toneMapped:false}):new THREE.MeshStandardMaterial({color:tint,roughness:.76}));
  }
  assets.add(geometry);const item=new THREE.Mesh(geometry,materials.get(key));item.position.set(x,y,z);world.add(item);return item;
 }
 const cube=new THREE.BoxGeometry(1,1,1);
 function box(x,y,z,w,h,d,color){const o=mesh(cube,color,x,y,z);o.scale.set(w,h,d);return o}
 const round=new THREE.SphereGeometry(1,24,16);
 const moon=mesh(round,0xffe7bb,-22,12,-76,true);moon.scale.setScalar(4);moon.material.fog=false;
 const banks=armyArt.scenery(world,4);
 assets.add(banks.geometry); materials.set('banks',banks.material);
 const fill=new THREE.DirectionalLight(0xffe2bf,.54);
 fill.position.set(4,6,8);world.add(fill);
 const glow=document.createElement('canvas');glow.width=glow.height=64;
 const brush=glow.getContext('2d'),fade=brush.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#fff');fade.addColorStop(.25,'#ffbe5590');fade.addColorStop(1,'#ff890000');
 brush.fillStyle=fade;brush.fillRect(0,0,64,64);
 const glowMap=new THREE.CanvasTexture(glow);
 const glowMat=new THREE.SpriteMaterial({map:glowMap,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.72});
 materials.set('glow',glowMat);
 function halo(x,y,z,size){
  const sprite=new THREE.Sprite(glowMat);sprite.position.set(x,y,z);sprite.scale.set(size,size,1);world.add(sprite);
 }
 halo(-22,12,-76,22);
 const stars=[];for(let i=0;i<180;i++)stars.push(Math.sin(i*37)*80,10+(i*17%43),-45-(i*13%52));
 const sky=new THREE.BufferGeometry();sky.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));
 const starlight=new THREE.PointsMaterial({color:0xfff2db,size:.15});world.add(new THREE.Points(sky,starlight));assets.add(sky);
 box(0,-.75,31.75,150,1,76,0x344f52);
 box(0,-.75,-51.75,150,1,76,0x344f52);
 const pine=new THREE.ConeGeometry(1,1,9);
 for(let i=0;i<65;i++){
  const x=(i%2?1:-1)*(8+(i*7%23)),z=9-(i*13%62),h=3+i%6;
  mesh(pine,0x214b45,x,h*.43,z).scale.set(1.7,h,1.7);
  mesh(pine,0x32635a,x,h*.73,z).scale.set(1.27,h*.75,1.27);
 }
 box(0,-.05,1,7,.35,15,0x917358);box(0,-.05,-26,7,.35,25,0x917358);
 for(let i=0;i<25;i++){
  const z=7-i*1.8;
  if(z>-14 && z<-6) continue;
  box(0,.13,z,6.15,.015,.045,0x655347);
 }
 box(0,-.28,-10,65,.16,7.5,0x177aa6);
 for(let i=0;i<32;i++){
  const x=Math.sin(i*4.1)*9;
  box(x,-.19,-6.5-i*.22,.4+i%4*.33,.015,.055,0x64bfdc);
 }
 const boards=[];
 for(let i=0;i<10;i++){
  const plank=box(0,.13,-6.8-i*.68,5,.22,.62,0xb38354);boards.push(plank);
 }
 for(const side of [-1,1]){
  box(side*2.45,.86,-10, .13,.16,7.4,0xb49465);
  for(const z of [-6.6,-10,-13.4])box(side*2.45,.53,z,.2,1.2,.2,0x855d41);
 }
 const tower=new THREE.CylinderGeometry(1.95,2.2,7,16),roof=new THREE.ConeGeometry(2.35,3.2,16);
 for(const x of [-7,-3.8,3.8,7]){
  mesh(tower,0x8795ae,x,3.4,-32);mesh(roof,0x386280,x,8.3,-32);
  for(let j=0;j<6;j++)box(x+Math.sin(j)*1.5,6.95,-32+Math.cos(j)*1.5,.55,.7,.55,0xb4bec6);
  mesh(cube,0xffcd7f,x,4.4,-30.03,true).scale.set(.45,1.34,.16);
  halo(x,4.4,-29.8,3.4);
 }
 box(0,6.3,-32,8,1.2,2.9,0xa4acb9);
 const grate=new THREE.Group();world.add(grate);grate.position.z=-31;
 for(let i=-4;i<=4;i++){const bar=box(i*.57,2.8,0,.15,5.8,.18,0x84664e);grate.add(bar)}
 for(const y of [1.4,3.9])grate.add(box(0,y,0,5,.19,.22,0xa99775));
 const lamps=[];
 for(const z of [3,-4,-15,-23,-29])for(const x of [-3.6,3.6]){
  box(x,.85,z,.20,1.8,.20,0x503929);
  mesh(pine,0x79593c,x,2.47,z).scale.set(.47,.48,.47);
  mesh(round,0xffd080,x,2.06,z,true).scale.set(.24,.38,.24);
  halo(x,2.06,z,2.7);
  if(x<0){const light=new THREE.PointLight(0xff9e41,1.42,9);light.position.set(x,2.3,z);world.add(light);lamps.push(light)}
 }
 const sign=box(-2.55,1.1,2,.22,2.3,.22,0x98683f);
 const board=box(sign.position.x,2.05,2,2.5,.85,.21,0x73523e);
 const label=document.createElement('canvas');label.width=256;label.height=96;
 const ink=label.getContext('2d');ink.fillStyle='#785539';ink.fillRect(0,0,256,96);
 const right=Math.random()<.5,arrow=right?'→':'←';ink.fillStyle='#fff1b5';ink.font='bold 100px sans-serif';ink.textAlign='center';ink.fillText(arrow,128,84);
 const texture=new THREE.CanvasTexture(label),signMat=new THREE.MeshBasicMaterial({map:texture});
 const face=new THREE.PlaneGeometry(2.4,.81);const marker=new THREE.Mesh(face,signMat);marker.position.copy(board.position);marker.position.z+=.12;world.add(marker);assets.add(face);
 const missing=2+Math.floor(Math.random()*5);
 const minTot=range<=10?7:Math.floor(range*0.6);
 const total=minTot+Math.floor(Math.random()*(range-minTot+1));
 const key=2+Math.floor(Math.random()*(total-3));
 const keyStep=range>=50?2:1;
 const keyChoices=key-keyStep>=1?[key-keyStep,key,key+keyStep]:[key,key+keyStep,key+keyStep*2];
 boards.slice(-missing).forEach(p=>p.visible=false);
 const steps=[
  {title:'月下路牌',prompt:'路牌 '+arrow+' 指向邊一邊？',choices:['左邊','右邊'],answer:right?'右邊':'左邊',hint:'跟住箭嘴尖端嘅方向。'},
  {title:'修復木橋',prompt:'木橋要 10 塊板，已有 '+(10-missing)+' 塊，欠幾多塊？',choices:[missing-1,missing,missing+1],answer:missing,hint:'由已有嘅板數，數到 10。'},
  {title:'升起城閘',prompt:'填上密碼　'+(total-key)+' ＋ □ ＝ '+total,choices:keyChoices,answer:key,hint:'由右邊嘅總數減去已知數。'}
 ];
 const el=id=>document.getElementById(id),card=el('escortCard'),choices=el('escortChoices');
 let stage=0,travel=0,elapsed=0,z=5,x=0,finished=false;
 const stops=[5,-5,-24,-33];
 world.add(princess.group);
 function present(){
  const step=steps[stage];card.hidden=false;el('escortTitle').textContent=(stage+1)+'／3　'+step.title;
  el('escortPrompt').textContent=step.prompt;el('escortNote').textContent='';
  const values=step.choices||[step.answer-1,step.answer,step.answer+1];
  const offset=Math.floor(Math.random()*values.length);
  choices.replaceChildren(...values.map((_,i)=>{
   const value=values[(i+offset)%values.length],button=document.createElement('button');button.textContent=value;
   button.onclick=()=>{
    if(!active()||travel||finished)return;
    if(value!==step.answer){el('escortNote').textContent=step.hint;return}
    choices.replaceChildren();el('escortNote').textContent=['✓ 方向正確，出發！','✓ 木橋修復！','✓ 密碼正確，歡迎返城！'][stage];travel=.001;
   };return button;
  }));
 }
 const sparks=new THREE.BufferGeometry(),positions=new Float32Array(90*3);
 sparks.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const gold=new THREE.PointsMaterial({color:0xffdc78,size:.2,transparent:true});
 const celebration=new THREE.Points(sparks,gold);celebration.frustumCulled=false;celebration.visible=false;world.add(celebration);
 present();
 return {draw(dt){
  elapsed+=dt;
  if(travel&&!finished){
   travel=Math.min(1,travel+dt/(stage===2?3:2));const ease=travel*travel*(3-2*travel);
   z=stops[stage]+(stops[stage+1]-stops[stage])*ease;
   x=stage===0?(right?1:-1)*Math.sin(Math.PI*ease)*2:0;
   if(stage===1)boards.slice(-missing).forEach((p,i)=>p.visible=ease*missing>=i);
   if(stage===2){grate.position.y=ease*6;celebration.visible=!reduced;for(let i=0;i<90;i++){const p=(ease*1.7+i%3*.32)%1;positions[i*3]=(i%3-1)*4+Math.cos(i*2.4)*p*3;positions[i*3+1]=8+Math.sin(i*2.4)*p*3-p*p;positions[i*3+2]=-32+Math.sin(i)*p}sparks.attributes.position.needsUpdate=true;lamps.forEach(l=>l.intensity=1+ease*2)}
   if(travel===1){stage++;travel=0;if(stage===3){finished=true;finish()}else present()}
  }
  princess.group.position.set(x,.14,z);
  const targetYaw=travel&&!finished?Math.PI:0.28;
  princess.group.rotation.y+=(targetYaw-princess.group.rotation.y)*Math.min(1,dt*8);
  princess.pose(camera,elapsed*7,reduced||!travel?0:.85);
  const aspect=renderer.domElement.clientWidth/Math.max(1,renderer.domElement.clientHeight);
  if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix()}
  camera.position.set(3.2,5.3,z+(aspect<1?15:10));camera.lookAt(0,1.55,z-3);
  renderer.render(world,camera);
 },dispose(){
  princess.group.rotation.y=0;
  world.remove(princess.group);card.hidden=true;choices.replaceChildren();
  assets.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());sparks.dispose();gold.dispose();starlight.dispose();signMat.dispose();texture.dispose();glowMap.dispose();
 }};
}