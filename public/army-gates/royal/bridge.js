// All parts of the causeway use the same ground coordinates as the combat simulation.
function createCauseway(scene,extraSpan){
  const T=THREE,root=new T.Group(),loader=new T.TextureLoader();
  scene.add(root);
  const stone=new T.MeshPhongMaterial({shininess:12});
  const roof=new T.MeshPhongMaterial({shininess:28});
  const brick=armyArt.masonryMat('#fff4e9','#997c63','#fffbf6',4,2);
  const tiles=armyArt.masonryMat('#eeeafc','#6d6888','#ffffff',5,2);
  const gold=new T.MeshPhongMaterial({color:0xffae27,shininess:55,specular:0xffdf8b});
  const dark=new T.MeshBasicMaterial({color:new T.Color(0x211329).convertSRGBToLinear(),toneMapped:false});
  const flag=new T.MeshPhongMaterial({side:T.DoubleSide});
  const glow=new T.MeshBasicMaterial({color:0xffe590,toneMapped:false});
  const shade=new T.MeshBasicMaterial({color:0x1a0f25,transparent:true,opacity:.32,depthWrite:false});
  const theme=[
    [0xffe2b3,0x154da6,0xb80b24],
    [0xd68a57,0x712233,0xff5104],
    [0x899dc9,0x292487,0x7825c7]
  ];
  const box=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,8),cone=new T.ConeGeometry(1,1,16);
  const drum=new T.CylinderGeometry(1,1,1,16);
  const list=new Map(),temp=new T.Object3D();
  function part(shape,mat,x,y,z,w,h,d,ry=0,rx=0,rz=0){
    const id=shape.uuid+mat.uuid;
    if(!list.has(id))list.set(id,{shape,mat,items:[]});
    temp.position.set(x,y,z-extraSpan);temp.rotation.set(rx,ry,rz);temp.scale.set(w,h,d);
    temp.updateMatrix();list.get(id).items.push(temp.matrix.clone());
  }
  function wall(x,z,w,h,d){
    part(box,brick,x,h/2-1,z,w,h+2,d);
    part(box,gold,x,h-.6,z,w+.14,.16,d+.14);
    part(box,stone,x,h-.29,z,w+.27,.36,d+.27);
    const n=Math.round(w/1.55);
    for(let i=0;i<n;i++)part(box,stone,x+((i+.5)/n-.5)*w,h+.45,z,.87,1,d);
  }
  function spire(x,z,r,h){
    part(drum,brick,x,h/2-1,z,r,h+2,r);
    for(const [y,k,m] of [[.4,1.1,stone],[1.1,1.04,gold],[h-1.35,1.05,gold],[h-.75,1.12,stone],[h-.24,1.17,gold]]){
      part(drum,m,x,y,z,r*k,m===gold ? .24 : .8,r*k);
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      part(box,dark,x+Math.sin(a)*r,h-2.6,z+Math.cos(a)*r,.32,1.08,.12,a);
    }
    part(cone,tiles,x,h+1.95,z,r*1.18,4.25,r*1.18);
    for(let i=0;i<3;i++){
      const k=1-i*.28;
      part(drum,gold,x,h+.08+i*1.17,z,r*1.16*k,.11,r*1.16*k);
    }
    part(sphere,gold,x,h+4,z,.35,.35,.35);
    part(cone,gold,x,h+4.78,z,.18,1.6,.18);
    part(sphere,shade,x+.65,.035,z+.74,r*1.32,.022,r*1.1);
  }
  for(const s of [-1,1]){
    wall(s*17.7,-31,25.5,5.4,3.2);
    spire(s*8.7,-28,3.38,6.9);
    spire(s*20.4,-29.8,3.85,6);
    for(const x of [13.3,16.3,25]){
      part(box,flag,x*s,3.1,-29.25,1.94,4.7,.12);
      part(box,gold,x*s,3.25,-29.11,.85,.85,.14,0,0,.785);
      part(box,gold,x*s,5.35,-29.1,2.46,.22,.23);
    }
    // Matching lookout towers mark the two stretches of the longer bridge.
    for(const z of [-9,9]){
      spire(s*14.4,z,2.45,4.5);
      part(box,flag,s*14.4,3,z+2.47,1.48,2.42,.1);
      part(box,gold,s*14.4,3.28,z+2.54,.64,.64,.12,0,0,.785);
    }
    // Stone parapets with inset posts, bevelled caps, lanterns and cast shadows.
    const centre=1+extraSpan/2,length=61+extraSpan;
    part(box,stone,11.55*s,-1,centre,1,3.25,length);
    part(box,stone,11.55*s,.77,centre,1.28,.34,length);
    part(box,gold,11.55*s,.99,centre,.18,.06,length);
    part(box,shade,10.78*s,.02,centre,.95,.02,length);
    for(let i=0;i<17+Math.ceil(extraSpan/3.25);i++){
      const x=11.55*s,z=-23+i*3.25;
      part(box,stone,x,1.02,z,1.33,1.75,1.32);
      part(box,gold,x,1.77,z,1.53,.21,1.49);
      part(box,stone,x,2,z,1.63,.28,1.63);
      part(box,shade,x-s*.64,.035,z+.45,1.64,.015,1.53,.18);
      if(i%2===0){
        part(drum,gold,x,2.25,z,.51,.31,.51);
        part(sphere,glow,x,2.8,z,.38,.53,.38);
        part(cone,roof,x,3.48,z,.59,.65,.59);
        part(sphere,gold,x,3.89,z,.13,.2,.13);
      }
    }
  }
  wall(0,-31.6,11.6,6.1,3.5);
  // Archway with a rising grille. The path from the gate to the first rank is clear.
  part(box,dark,0,2.5,-29.69,8.9,5.3,.5);
  for(const side of [-1,1]){
    part(box,gold,side*4.46,2.35,-29.15,.34,5.2,.6);
    part(box,stone,side*4.9,2.35,-29.15,.56,5.2,.6);
  }
  part(box,gold,0,5,-29.22,9.2,.35,.58);
  part(box,shade,0,.02,-28.6,9,.03,2.55);
  for(const {shape,mat,items} of list.values()){
    const batch=new T.InstancedMesh(shape,mat,items.length);
    items.forEach((m,i)=>batch.setMatrixAt(i,m));
    batch.frustumCulled=false;root.add(batch);
  }
  const defence=new T.Group();root.add(defence);
  for(let i=-7;i<=7;i++){
    const segment=new T.Mesh(box,new T.MeshBasicMaterial({color:0x0966d2,toneMapped:false}));
    segment.position.set(i*.63,.04,-5.5);segment.scale.set(.48,.06,.15);defence.add(segment);
  }
  const grille=new T.Group();grille.position.z=-extraSpan;root.add(grille);
  const danger=new T.Group();root.add(danger);
  const red=new T.MeshBasicMaterial({color:0xff2600,transparent:true,opacity:.26,depthWrite:false,toneMapped:false});
  const warning=new T.Mesh(new T.PlaneGeometry(4.3,1).rotateX(-Math.PI/2),red);
  const rim=new T.MeshBasicMaterial({color:0xff9400,transparent:true,opacity:.86,depthWrite:false,toneMapped:false});
  const outer=new T.Mesh(new T.RingGeometry(1.92,2.08,48).rotateX(-Math.PI/2),rim);
  danger.add(warning,outer);
  const rails=[-1,1].map(()=>{
    const line=new T.Mesh(box,rim);danger.add(line);return line;
  });
  const wave=new T.Group();root.add(wave);
  for(let i=0;i<3;i++){
    const band=new T.Mesh(new T.TorusGeometry(2.4,.105,6,32,Math.PI*.8),
      new T.MeshBasicMaterial({color:i===1?0xfff4b2:0xff3700,toneMapped:false}));
    band.rotation.set(Math.PI/2,0,Math.PI*.1);
    band.position.z=-2.2-i*.33;wave.add(band);
  }
  const dust=new T.Mesh(new T.RingGeometry(.92,1,40).rotateX(-Math.PI/2),rim);
  root.add(dust);
  for(let i=-5;i<=5;i++){
    const bar=new T.Mesh(box,gold);bar.position.set(i*.78,2.5,-29.1);bar.scale.set(.18,5,.22);grille.add(bar);
  }
  const water=new T.Mesh(new T.PlaneGeometry(220,160).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{waterMap:{value:loader.load('art/water.webp')},phase:{value:0},region:{value:0}},
    vertexShader:`varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;uniform sampler2D waterMap;uniform float phase;uniform float region;
      void main(){
        vec2 q=p.xz*.039;
        vec3 a=texture2D(waterMap,fract(q+vec2(.003,-.012)*phase)).rgb;
        vec3 b=texture2D(waterMap,fract(q.yx*1.75+vec2(.012,.007)*phase)).rgb;
        vec3 col=mix(a,b,.34);
        float foam=smoothstep(.12,.7,col.r);
        if(region>.5)col=region<1.5 ? mix(vec3(.48,.055,.012),vec3(1.,.63,.055),clamp(foam+.9*col.r,0.,1.))
           : col*vec3(.37,.41,1.)+vec3(.08,.01,.08);
        float bank=abs(p.x)-11.;
        col*=.61+.39*smoothstep(0.,6.,bank);
        col+=vec3(.24,.19,.12)*smoothstep(.31,.46,b.r)*(1.-smoothstep(.2,2.6,bank));
        gl_FragColor=vec4(col,1.);
      }`
  }));
  water.position.set(0,-2.15,-9-extraSpan/2);root.add(water);
  let region=-1;
  return function draw(game,reduced){
    root.visible=game.stagePhase==='combat'||game.stagePhase==='advance';
    if(!root.visible)return;
    const g=game.giants[0];
    danger.visible=!!g?.aimed && !g.resolved;
    wave.visible=dust.visible=!!g?.landed && !g.resolved;
    if(danger.visible){
      const start=g.landed?g.originZ:g.z+2;
      const x=g.landed?g.originX:g.x;
      const len=2.65-start;
      const angle=Math.atan2(g.target-x,len);
      warning.position.set((g.target+x)/2,.06,start+len/2);
      warning.rotation.y=angle;warning.scale.z=Math.hypot(len,g.target-x);
      outer.position.set(g.target,.095,2.65);
      rails.forEach((line,i)=>{
        const side=i?1:-1;
        line.scale.set(.11,.02,warning.scale.z);
        line.rotation.y=angle;
        line.position.copy(warning.position);
        line.position.x+=side*2.14*Math.cos(angle);
        line.position.z-=side*2.14*Math.sin(angle);
      });
      red.opacity=g.landed ? .24 : .46;
      if(g.landed){
        wave.position.set(x+(g.target-x)*g.pulse,.32,start+len*g.pulse);
        wave.rotation.y=angle;
        dust.position.set(x,.08,start);
        dust.scale.setScalar(.8+g.pulse*7);
        dust.visible=g.pulse<.48;
      }
    }
    const next=game.stageIdx;
    if(region!==next){
      region=next;
      [stone,roof,flag].forEach((mat,i)=>mat.color.setHex(theme[region][i]).convertSRGBToLinear());
      brick.color.copy(stone.color);tiles.color.copy(roof.color);
      water.material.uniforms.region.value=region;
    }
    water.material.uniforms.phase.value=reduced?0:game.t;
    defence.visible=game.stagePhase==='combat' && game.roadLeft<2;
    const open=game.stagePhase==='advance'
      ? Math.max(0,1-game.phaseT/.55,Math.min(1,(game.phaseT-.78)/.62))
      : Math.min(1,game.marchTime/.95);
    grille.scale.y=Math.max(.01,1-open);
    grille.position.y=5*open;
  };
}
