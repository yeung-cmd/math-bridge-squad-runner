// The moving stonework and units share a ground plane and a single distance clock.
function createMarch(scene,capacity){
  const T=THREE;
  const roadMaps=['trial/castle.webp','royal/ember.webp','royal/royal.webp']
    .map(src=>new T.TextureLoader().load(src));
  const road=new T.Mesh(new T.PlaneGeometry(20,39).rotateX(-Math.PI/2),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{stone:{value:roadMaps[0]},distanceRun:{value:0},fade:{value:1}},
      vertexShader:`varying vec2 vUv;
        void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`varying vec2 vUv;
        uniform sampler2D stone; uniform float distanceRun,fade;
        void main(){
          float edge=abs(vUv.x-.5)*2.;
          float run=vUv.y*39.+distanceRun;
          vec2 tile=vec2(.5+(vUv.x-.5)*.52,.018+.22*abs(mod(run/6.,2.)-1.));
          vec3 paving=texture2D(stone,tile).rgb;
          float stripe=abs(edge-.78);
          float gem=abs(mod(run,4.)-2.)+stripe*10.;
          if(stripe<.037 || gem<.48){
            paving=mix(paving,vec3(.26,.14,.08),.74);
            if(stripe<.021 || gem<.36)paving=vec3(.95,.70,.25);
            if(gem<.21)paving=vec3(.05,.37,.55);
          }
          float alpha=(1.-smoothstep(.79,1.,edge))*(1.-smoothstep(.64,.87,vUv.y));
          gl_FragColor=vec4(paving,alpha*fade);
        }`
    }));
  road.position.set(0,-.055,-10.5);
  road.renderOrder=-10;
  scene.add(road);

  function paint(draw){
    const canvas=document.createElement('canvas'); canvas.width=canvas.height=128;
    draw(canvas.getContext('2d'));
    const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;return map;
  }
  function streak(hot){
    return paint(c=>{
      const ink=hot?'#a33204':'#0031a1', glow=hot?'#ffaf11':'#03ccff';
      c.lineCap='round';
      for(const [width,color] of [[37,ink],[28,glow],[13,'#fffdeb']]){
        c.shadowColor=glow;c.shadowBlur=width===37?16:3;
        c.fillStyle=color;c.beginPath();c.moveTo(64,3);c.lineTo(64-width*.5,30);
        c.lineTo(64,125);c.lineTo(64+width*.5,30);c.closePath();c.fill();
      }
    });
  }
  const trail=[streak(false),streak(true)];
  const hit=paint(c=>{
    c.translate(64,64);
    c.shadowColor='#ff6612';c.shadowBlur=8;c.strokeStyle='#ff9416';c.lineWidth=6;
    c.beginPath();c.arc(0,0,35,0,2*Math.PI);c.stroke();
    c.beginPath();
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8,r=i%2?14:i%4?41:60;
      c.lineTo(r*Math.cos(angle),r*Math.sin(angle));
    }
    c.closePath();c.fillStyle='#fffdc9';c.stroke();c.fill();
  });
  function sprites(w,h,map,count){
    const mesh=new T.InstancedMesh(new T.PlaneGeometry(w,h),
      new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide}),count);
    mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=1;
    scene.add(mesh);return mesh;
  }
  const shots=sprites(1.05,3.5,trail[0],capacity), sparks=sprites(1,1,hit,72);
  const impacts=Array.from({length:72},()=>({life:0}));
  const pin=new T.Object3D();
  let next=0;
  function impact(x,y,z,size=1.7){
    Object.assign(impacts[next],{x,y,z,size,life:.26});
    next=(next+1)%impacts.length;
  }
  function reset(){
    for(const p of impacts)p.life=0;
    shots.count=sparks.count=0;
  }
  function draw(game,arrows,dt,camera,cinematic,reduced){
    const phase=game.stagePhase;
    road.visible=phase==='combat'||phase==='advance';
    const u=road.material.uniforms;
    u.stone.value=roadMaps[game.stageIdx];
    u.distanceRun.value=reduced?0:game.distance;
    u.fade.value=cinematic?0:phase==='advance'?Math.max(0,1-game.phaseT*.65):1;
    shots.material.map=trail[game.frenzyT>0?1:0];
    pin.scale.setScalar(1);
    shots.count=0;
    if(!cinematic)for(const a of arrows){
      if(!a.on || !a.visible)continue;
      pin.position.set(a.x-a.slope*1.18,a.y,a.z+1.18);
      pin.rotation.set(-1.18,-Math.atan(a.slope),0,'YXZ');
      pin.updateMatrix();shots.setMatrixAt(shots.count++,pin.matrix);
    }
    shots.instanceMatrix.needsUpdate=true;
    sparks.count=0;
    pin.quaternion.copy(camera.quaternion);
    for(const p of impacts){
      if(p.life<=0)continue;
      p.life=Math.max(0,p.life-dt);
      pin.scale.setScalar(p.size*Math.sin(Math.PI*p.life/.32)*(reduced ? .55 : 1));
      pin.position.set(p.x,p.y,p.z);pin.updateMatrix();
      sparks.setMatrixAt(sparks.count++,pin.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
  }
  return {impact,reset,draw};
}
