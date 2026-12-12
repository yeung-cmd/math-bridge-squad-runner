// One instanced mesh per joint type. The cape is a pleated surface with a stitched border.
function createKnights(canvas, battle=null) {
  const T=THREE, scene=battle?.scene || new T.Scene(), camera=new T.PerspectiveCamera(42,4/3,.1,75);
  const renderer=battle?.renderer || new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.outputEncoding=T.sRGBEncoding;
  camera.position.set(0,4.8,10);
  camera.lookAt(0,3,0);
  let budget=false;
  const resize=()=>{
    const width=Math.min(budget?820:1600,Math.round(canvas.clientWidth*devicePixelRatio));
    renderer.setSize(width,Math.round(width*.75),false);
  };
  if(!battle){
  new ResizeObserver(resize).observe(canvas); resize();
  scene.add(new T.HemisphereLight(0xfffcfa,0xffd8ad,.73));
  const sun=new T.DirectionalLight(0xffe1b2,1.12);
  sun.position.set(-5,8,3);scene.add(sun);
  const rim=new T.DirectionalLight(0xb5deff,1.2);
  rim.position.set(2,4,-5);scene.add(rim);
  }
  const gold=0xffb51d,blue=0x0645b6,steel=0x8999b4,dark=0x1c2846;
  const metal=new T.MeshPhongMaterial({toneMapped:false,vertexColors:true,specular:0x575757,shininess:30});
  const ball=new T.SphereGeometry(1,10,7), band=new T.CylinderGeometry(1,1,1,12);
  const parts=[],simple=[],levels=[];
  const lowBall=new T.SphereGeometry(1,6,4),lowBand=new T.CylinderGeometry(1,1,1,7);
  function piece(shape,color,x,y,z,w,h,d,angle=0){
    for(const list of [parts,simple]){
      const geo=(list===parts?shape:shape===ball?lowBall:lowBand).clone();
      geo.scale(w,h,d);geo.rotateX(angle);geo.translate(x,y,z);
      const c=new T.Color(color).convertSRGBToLinear(),rgb=new Float32Array(geo.attributes.position.count*3);
      for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
      geo.setAttribute('color',new T.BufferAttribute(rgb,3));
      list.push(geo);
    }
  }
  function batch(geometry,mat){
    const m=new T.InstancedMesh(geometry,mat,battle?320:112);
    m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);
    return m;
  }
  function joint(){
    const g=T.BufferGeometryUtils.mergeBufferGeometries(parts);
    parts.splice(0).forEach(p=>p.dispose());
    const mesh=batch(g,metal);
    levels.push([mesh,T.BufferGeometryUtils.mergeBufferGeometries(simple)]);
    simple.splice(0).forEach(p=>p.dispose());
    return mesh;
  }
  piece(ball,dark,0,1.16,0,.27,.41,.19);
  piece(band,gold,0,.96,0,.24,.075,.19);
  piece(ball,steel,0,1.62,0,.183,.221,.19);
  piece(band,dark,0,1.59,0,.192,.11,.197);
  piece(band,gold,0,1.66,0,.197,.028,.201);
  piece(band,gold,0,1.53,0,.193,.033,.192);
  piece(ball,gold,0,1.72,0,.032,.134,.164);
  piece(ball,gold,0,1.85,0,.07,.06,.07);
  for(let i=0;i<7;i++){
    const a=i*.38;
    piece(ball,i<3?0x2580ef:blue,0,1.86+.15*Math.sin(a),.18-.18*Math.cos(a),.056,.065,.094,1.4-a);
  }
  for(const s of [-1,1]){
    piece(ball,steel,s*.28,1.345,0,.164,.135,.194);
    piece(ball,gold,s*.28,1.384,0,.171,.126,.201);
    piece(ball,blue,s*.28,1.415,0,.157,.115,.19);
    piece(ball,gold,s*.28,1.448,.15,.047,.044,.04);
  }
  const body=joint();
  body.material=metal.clone();
  piece(ball,dark,0,-.203,0,.111,.264,.118);
  piece(band,gold,0,-.34,0,.118,.051,.118);
  piece(ball,steel,0,-.425,0,.117,.123,.122);
  const thigh=joint();
  piece(ball,steel,0,-.18,0,.103,.196,.106);
  piece(band,gold,0,-.074,0,.113,.045,.115);
  piece(band,dark,0,-.324,0,.095,.117,.099);
  piece(ball,dark,0,-.383,-.053,.105,.081,.175);
  piece(ball,gold,0,-.37,-.143,.102,.055,.094);
  const shin=joint();
  piece(ball,dark,0,-.14,0,.083,.17,.095);
  piece(ball,steel,0,-.35,-.08,.092,.17,.096,.54);
  piece(band,gold,0,-.39,-.108,.099,.045,.099,.54);
  piece(ball,dark,0,-.487,-.17,.085,.096,.089);
  const arm=joint();
  const cloth=new T.PlaneGeometry(1,1,16,9),v=cloth.attributes.position;
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),f=.5-v.getY(i);
    v.setXYZ(i,x*(.46+.41*f),1.45-f*(1.02-.11*Math.abs(x)),
      .186+.52*f*f+(.025+.055*f)*Math.sin(20*x+f));
  }
  cloth.computeVertexNormals();
  function surface(paint){
    const c=document.createElement('canvas');c.width=c.height=256;paint(c.getContext('2d'));
    const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;return tex;
  }
  const clothMap=surface(c=>{
    c.fillStyle='#073baf';c.fillRect(0,0,256,256);
    c.strokeStyle='#ffca4e';c.lineWidth=6;c.strokeRect(4,4,248,248);
    c.lineWidth=2;c.strokeRect(12,12,232,232);
    c.translate(128,81);c.scale(.78,.44);
    c.fillStyle='#ffcc4c';
    c.fill(new Path2D('M0 -73 Q-49 -36 -15 7 Q-72 -54 -71 12 L-39 24 Q-49 -7 -16 19 H-38 V32 H-13 L0 59 L13 32 H38 V19 H16 Q49 -7 39 24 L71 12 Q72 -54 15 7 Q49 -36 0 -73'));
  });
  const cape=batch(cloth,new T.MeshPhongMaterial({toneMapped:false,map:clothMap,side:T.DoubleSide,shininess:9}));
  const shade=surface(c=>{
    const g=c.createRadialGradient(128,128,5,128,128,127);
    g.addColorStop(0,'rgba(46,22,13,.73)');g.addColorStop(1,'rgba(49,24,10,0)');
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const shadow=batch(new T.PlaneGeometry(1.45,1.05).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));
  const object=new T.Object3D(),base=new T.Matrix4(),hip=new T.Matrix4(),local=new T.Matrix4();
  function place(mesh,index,parent,x,y,z,rx=0,ry=0,rz=0){
    object.position.set(x,y,z);object.rotation.set(rx,ry,rz);object.updateMatrix();
    local.multiplyMatrices(parent,object.matrix);mesh.setMatrixAt(index,local);
  }
  const battleScale=new T.Vector3(1.48,1.48,1.48);
  const guardScale=new T.Vector3(1.4,1.4,1.4),fullScale=new T.Vector3(.91,.91,.91),smallScale=new T.Vector3(.73,.73,.73);
  const red=new T.Color(3,.08,.05),white=new T.Color(1,1,1);
  function draw(time,total,move,charge,guards){
    const n=Math.min(battle?160:52,total);
    const colsMax=battle ? Math.min(18,Math.max(5,Math.ceil(Math.sqrt(n*2)))) : n<=20?6:10;
    const rows=Math.ceil(n/colsMax);
    const spacing=Math.min(1.44,15.8/colsMax);
    if(battle)battleScale.setScalar(Math.min(1.98,spacing*1.5));
    for(let i=0;i<n+guards;i++){
      const guard=i>=n,j=guard?i-n:i;
      const row=Math.floor(j/colsMax),cols=Math.min(colsMax,n-row*colsMax);
      let x=guard?[-4.55,4.55,-2.83,2.83][j]:(j%colsMax-(cols-1)/2)*(n<=20?1.07:.79)+move+.1*Math.sin(i*41)+.19*(row%2-.5);
      let z=guard?-42:1.25-(rows-1-row)*(n<=20?.91:.58)-.05*Math.abs(x-move)-charge*2.3+.11*Math.cos(i*23);
      if(battle){
        const halfWidth=(colsMax-1)*spacing*.5;
        const centre=move*.74;
        const stepX=spacing*Math.min(1,(10.55-Math.abs(centre))/halfWidth);
        x=centre+(j%colsMax-(cols-1)/2)*stepX+.055*Math.sin(i*41);
        z=2.7-charge*3.105+row*Math.min(1.17,6.12/Math.max(1,rows-1))+.06*Math.cos(i*23);
      }
      const phase=time*(guard?1.4:6.6)+j*2.39;
      const stride=Math.sin(phase)*(guard?.03:.48);
      const bounce=guard?0:.052*Math.abs(Math.sin(phase));
      const yaw=guard?Math.PI:Math.atan2(-x,14)*-1-move*.13;
      base.makeRotationY(yaw);
      base.scale(guard?guardScale:n<=20?fullScale:smallScale);
      if(battle)base.scale(battleScale);
      if(!battle)for(const mesh of [body,cape])mesh.setColorAt(i,guard?red:white);
      base.setPosition(x,0,z);
      place(shadow,i,base,.22,0,.09);
      place(body,i,base,0,bounce,0,-.11,0,stride*.04);
      place(cape,i,base,0,bounce,0,-.11-.04*Math.sin(phase),stride*.18);
      for(const s of [-1,1]){
        const index=i*2+(s+1)/2;
        place(arm,index,base,s*.333,1.34+bounce,0,-stride*s,0,s*.14);
        place(thigh,index,base,s*.14,.88+bounce,0,stride*s+.13);
        hip.copy(local);
        place(shin,index,hip,0,-.425,0,-.16-Math.max(0,-stride*s)*1.25);
      }
    }
    for(const mesh of [body,arm,thigh,shin,cape,shadow]){
      mesh.count=(n+guards)*([arm,thigh,shin].includes(mesh)?2:1);
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
    if(!battle)renderer.render(scene,camera);
  }
  function reduceCost(){
    if(budget)return;
    budget=true;
    for(const [mesh,geometry] of levels){
      mesh.geometry.dispose();
      mesh.geometry=geometry;
    }
    if(!battle)resize();
  }
  return {draw,renderer,reduceCost};
}
