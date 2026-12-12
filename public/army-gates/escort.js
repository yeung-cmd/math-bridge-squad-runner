/* Night journey uses the same renderer and animated princess as the siege. */
function createRoyalEscort({renderer,princess,range,reduced,active,finish}){
 const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(46,1,.1,170);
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
 const fill=new THREE.DirectionalLight(0xffe2bf,.72);
 fill.position.set(4,6,8);world.add(fill);
 const river=box(0,-.28,-10,70,.16,7.5,0x177aa6);
 for(let i=0;i<95;i++){
  const x=Math.sin(i*4.1)*15;
  const wave=box(x,-.19,-6.5-(i%24)*.30,.3+i%4*.28,.015,.055,0x64bfdc);
  river.attach(wave);
 }
 const boards=[];
 for(let i=0;i<10;i++){
  const plank=box(0,.13,-6.8-i*.68,5,.22,.62,0xb38354);boards.push(plank);
 }
 for(const side of [-1,1]){
  box(side*2.45,.86,-10, .13,.16,7.4,0xb49465);
  for(const z of [-6.6,-10,-13.4])box(side*2.45,.53,z,.2,1.2,.2,0x855d41);
 }
 const grate=new THREE.Group();world.add(grate);grate.position.z=-31;
 for(let i=-4;i<=4;i++){const bar=box(i*.57,2.8,0,.15,5.8,.18,0x84664e);grate.add(bar)}
 for(const y of [1.4,3.9])grate.add(box(0,y,0,5,.19,.22,0xa99775));
 const sign=box(2.05,1.1,2,.22,2.3,.22,0x98683f);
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
 let stage=0,travel=0,z=5,x=0,finished=false;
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

  if(travel&&!finished){
   travel=Math.min(1,travel+dt/(stage===2?3:2));const ease=travel*travel*(3-2*travel);
   z=stops[stage]+(stops[stage+1]-stops[stage])*ease;
   x=stage===0?(right?1:-1)*Math.sin(Math.PI*ease)*2:0;
   if(stage===1)boards.slice(-missing).forEach((p,i)=>p.visible=ease*missing>=i);
   if(stage===2){grate.position.y=ease*6;celebration.visible=!reduced;for(let i=0;i<90;i++){const p=(ease*1.7+i%3*.32)%1;positions[i*3]=(i%3-1)*4+Math.cos(i*2.4)*p*3;positions[i*3+1]=8+Math.sin(i*2.4)*p*3-p*p;positions[i*3+2]=-32+Math.sin(i)*p}sparks.attributes.position.needsUpdate=true;}
   if(travel===1){stage++;travel=0;if(stage===3){finished=true;finish()}else present()}
  }
  princess.group.position.set(x-2.4*(1-(stage>0?Math.min(1,travel*7):0)),.1,z);
  princess.group.rotation.y=.13;
  sign.visible=board.visible=marker.visible=stage===0;
  grate.visible=stage===2;
  const aspect=renderer.domElement.clientWidth/Math.max(1,renderer.domElement.clientHeight);
  if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix()}
  camera.position.set(0,5.9,z+13);camera.lookAt(0,1.3,z-2);
  renderer.render(world,camera);
 },dispose(){
  princess.group.rotation.y=0;
  world.remove(princess.group);card.hidden=true;choices.replaceChildren();
  assets.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());sparks.dispose();gold.dispose();signMat.dispose();texture.dispose();
 }};
}