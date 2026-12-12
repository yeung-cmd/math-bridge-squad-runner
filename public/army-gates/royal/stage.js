// Keep the playfield in world coordinates. Only the distant scenery is painted.
function royalStage(scene) {
  const plates=['trial/castle.webp','royal/ember.webp','royal/royal.webp','royal/night.webp'];
  const layers=[...document.querySelectorAll('#vista img')];
  const images=new THREE.TextureLoader();
  const load=url=>{
    const t=images.load(url);
    t.encoding=THREE.sRGBEncoding;
    return t;
  };
  const arch=load('trial/arch.webp');
  const archGeometry=new THREE.PlaneGeometry(6.3,5.6);
  const frames=[false,true].map(green=>{
    const material=new THREE.MeshBasicMaterial({map:arch,transparent:true,alphaTest:.28,toneMapped:false,side:THREE.DoubleSide});
    if(green){
      material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          if(diffuseColor.b > diffuseColor.r*1.5 && vUv.y < .71)
            diffuseColor.rgb=vec3(.001,diffuseColor.b*.64,diffuseColor.b*.38);`);
      };
    }
    return material;
  });
  const tracks=new THREE.BoxGeometry(3.4,.17,.08);
  const under=new THREE.MeshBasicMaterial({color:0x15284b});
  function gate(side,lab){
    const grp=new THREE.Group(),panel=new THREE.Mesh(archGeometry,frames[side==='R'?1:0]);
    grp.rotation.x=-.43;
    panel.position.y=2.7;
    const bar=new THREE.Mesh(tracks,new THREE.MeshBasicMaterial({color:0xffd23f}));
    const track=new THREE.Mesh(tracks,under);
    bar.position.set(0,.27,.17);track.position.set(0,.27,.1);
    lab.position.set(0,2.22,.25);
    lab.scale.multiplyScalar(Math.min(1,3.25/lab.scale.x));
    grp.add(panel,track,bar,lab);
    return {grp,lab,bar,panel};
  }
  function figure(path,w,h){
    const group=new THREE.Group();
    const body=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map:load(path),transparent:true,alphaTest:.32,toneMapped:false,side:THREE.DoubleSide}));
    body.position.y=h/2;
    const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,24),
      new THREE.MeshBasicMaterial({transparent:true,color:0x321605,opacity:.25,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.scale.set(.38*w,.12*w,1);
    group.add(body,shadow);
    return {body,group};
  }
  function display(index,progress=0){
    for(const [i,img] of layers.entries()){
      const url=plates[Math.min(index+i,3)];
      if(img.getAttribute('src')!==url)img.src=url;
    }
    layers[1].style.opacity=String(progress);
  }
  const passage=document.getElementById('passage');
  function open(time,phase,advance,reduced){
    const raised=reduced || phase!=='combat' ? 1 : Math.min(1,time/.82);
    passage.style.opacity=phase==='combat' ? '1' : String(1-Number(layers[1].style.opacity));
    const zoom=reduced ? 1 : 1+advance*advance*1.6;
    passage.style.transform='scale('+raised*zoom+','+zoom+')';
    layers[0].style.transform='scale('+zoom+')';
  }
  return {gate,figure,display,open};
}
