// Sculpt the body along +Z. Both jaws pivot at the end of the gill section.
function reefShark(parent){
  shapes.fang??=new T.ConeGeometry(1,1,4)
  const fish=group(parent),upper=group(fish,0,-.1,.49),lower=group(fish,0,-.1,.49)
  const back=0x297594,belly=0xc1f4ed,ink=0x031526
  function skin(g,vertices,indices,colors){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    const m=new T.Mesh(geo,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:36,specular:0x559ab5}))
    g.add(m);return m
  }
  function hull(g,sections,half){
    const v=[],idx=[],c=[]
    sections.forEach(([z,w,h,y],i)=>{
      for(let j=0;j<=32;j++){
        const a=j*pi/32*(half||2),k=v.length/3
        v.push(w*cos(a),y+h*sin(a),z)
        const tint=new T.Color(back).lerp(new T.Color(belly),T.MathUtils.smoothstep(-sin(a),.06,.49))
        if(half===1&&j%32===0)tint.set(0xa7ebea)
        c.push(tint.r,tint.g,tint.b)
        if(i&&j){
          if(half===-1)idx.push(k-34,k,k-33,k-34,k-1,k)
          else idx.push(k-34,k-33,k,k-34,k,k-1)
        }
      }
    })
    return skin(g,v,idx,c)
  }
  const body=hull(fish,[[-2.68,.07,.105,.09],[-2.33,.115,.146,.07],[-1.92,.16,.2,.04],[-1.5,.235,.29,.012],[-1,.35,.409,0],[-.42,.49,.53,0],[.04,.555,.58,0],[.36,.564,.574,0],[.54,.55,.55,0]],0)
  hull(upper,[[-.08,.56,.674,0],[.29,.556,.621,0],[.63,.516,.531,.008],[.94,.459,.404,.027],[1.19,.352,.26,.05],[1.36,.192,.14,.072],[1.415,.002,.005,.096]],1)
  hull(lower,[[-.08,.56,.456,0],[.36,.526,.36,0],[.83,.459,.25,0],[1.1,.34,.16,0],[1.25,.17,.1,.014],[1.29,.004,.006,.017]],-1)
  function fin(g,points,width,axis=0){
    const v=[],c=[],idx=[],center=new T.Vector3()
    for(const p of points)center.add(new T.Vector3(...p))
    center.divideScalar(points.length)
    for(let side of [1,-1]){
      const q=center.toArray();q[axis]+=side*width;v.push(...q)
      c.push(...new T.Color(back).toArray())
    }
    points.forEach((p,i)=>{
      v.push(...p);c.push(...new T.Color(i===1?0x86faff:0x1d5477).toArray())
      const k=(i+1)%points.length+2;idx.push(0,i+2,k,1,k,i+2)
    })
    skin(g,v,idx,c)
  }
  fin(fish,[[0,.46,.08],[0,1.28,-.65],[0,.77,-.57],[0,.39,-.87]],.096)
  const tail=group(fish,0,.09,-2.61)
  fin(tail,[[0,.11,.19],[0,.99,-.74],[0,.45,-.59],[0,.01,-.26],[0,-.71,-.66],[0,-.49,-.28],[0,-.09,.17]],.09)
  const sphere=(g,col,x,y,z,w,h,d,light=false)=>{
    const m=mesh(g,'ball',col,x,y,z,w,h,d,light);m.material.flatShading=false;return m
  }
  for(const s of [-1,1]){
    fin(fish,[[s*.37,-.11,.24],[s*1.56,-.32,-.88],[s*.85,-.23,-.59],[s*.32,-.17,-.54]],.095,1)
    fin(fish,[[s*.19,-.14,-1.12],[s*.56,-.24,-1.72],[s*.19,-.19,-1.49]],.039,1)
    sphere(upper,ink,s*.478,.206,.755,.081,.085,.106)
    sphere(upper,0x5bffff,s*.503,.212,.826,.05,.053,.046,true)
    sphere(upper,ink,s*.508,.214,.857,.031,.038,.022)
    sphere(upper,0xffffff,s*.499,.236,.872,.011,.011,.011,true)
    sphere(upper,ink,s*.189,.158,1.32,.041,.016,.022)
    for(let j=0;j<5;j++){
      const m=sphere(fish,ink,s*(.549-j*.007),.022,.39-j*.098,.022,.163-j*.009,.014)
      m.rotation.x=-.2
    }
  }
  sphere(fish,0x260e29,0,-.072,.53,.548,.49,.085)
  for(const [g,s] of [[upper,1],[lower,-1]]){
    const gum=sphere(g,0x97294b,0,.004,.543,.54,.054,s===1?.855:.725)
    gum.rotation.x=-.031
    sphere(g,0x480f30,0,-s*.033,.44,.455,.058,.699)
    for(const side of [-1,1]){
      // Seal the edges of the palate up to the nose.
      const v=[],idx=[],c=[]
      for(let j=0;j<=16;j++){
        const k=j*2,a=j*pi/32
        v.push(side*.551*cos(a),.024*sin(a),.02+sin(a)*(s===1?1.36:1.25),0,.027,.02+sin(a)*(s===1?1.36:1.25))
        c.push(.26,.024,.074,.045,.002,.02)
        if(j)idx.push(k-2,k-1,k,k,k-1,k+1)
      }
      skin(g,v,idx,c)
    }
    if(s<0)sphere(g,0x922649,0,.054,.48,.32,.069,.42)
    const teeth=batches(g)
    for(let row=0;row<2;row++)for(let i=-8;i<=8;i++){
      const a=(i+row*.5)*.171,z=.26+(s===1?1.043:.95)*cos(a)-row*.089
      const h=(.118+.093*cos(a))*(row?.54:1)
      teeth.put('fang',row?0x95c3d6:0xfffbe1,(.491-row*.049)*sin(a),-s*(h*.5+.002),z,.04,h,.033,s>0?pi-.16:.16,a,0,false)
    }
    teeth.finish()
  }
  const attr=body.geometry.attributes.position
  const original=attr.array.slice()
  return {fish,animate(t,bite){
    upper.rotation.x=-.21*bite;lower.rotation.x=.055+.775*bite
    for(let i=0;i<attr.count;i++){
      const z=original[i*3+2],r=Math.max(0,-z/2.61)
      attr.setX(i,original[i*3]+.51*r*r*sin(t*4.4+z*1.7))
    }
    attr.needsUpdate=true
    tail.position.x=.51*sin(t*4.4-2.61*1.7)
    tail.rotation.y=.52*cos(t*4.4-2.61*1.7)
  }}
}

function sharkPlaza(){
  const scene=new T.Scene(),{put,finish}=batches(scene),cyan=0x4fffff,amber=0xff9a45
  scene.background=new T.Color(0x111334);scene.fog=new T.FogExp2(0x30215a,.029)
  const hemi=new T.HemisphereLight(0xbfeaff,0xd590bf,1.58)
  const key=new T.DirectionalLight(0xc1eeff,2.25),rim=new T.DirectionalLight(0x42ffff,3)
  key.position.set(-4,7,3);rim.position.set(2,4,-5);scene.add(hemi,key,rim)
  let seed=119
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  const palette=[cyan,0xff539b,amber,0x917cff]
  // Waterfront towers and a tiled promenade.
  for(let i=0;i<66;i++){
    const a=i*2.4,r=15+rand()*32,h=6+rand()*26
    const x=r*sin(a),z=r*cos(a),c=palette[i%4]
    put('box',0x171635,x,h/2,z,5,h,5,0,a)
    put('box',c,x,h,z,5.08,.1,5.08,0,a,0,true)
    for(let y=1;y<h;y+=1.25)for(let k=-2;k<=2;k++){
      if(rand()<.42)continue
      put('box',rand()<.33?c:0xffce94,x-2.51*sin(a)+k*.92*cos(a),y,z-2.51*cos(a)-k*.92*sin(a),.62,.38,.03,0,a,0,true)
    }
  }
  put('box',0x10132e,0,-.06,0,110,.1,110)
  for(let i=-13;i<=13;i++){
    put('box',0x273052,i,0,0,.016,.008,32)
    put('box',0x273052,0,0,i,32,.008,.016)
  }
  for(let s of [-1,1]){
    for(let j=0;j<3;j++){
      const x=s*(2.45+j*1.82)
      put('box',j===1?amber:cyan,x,.014,0,.036,.016,21,0,0,0,true)
    }
    for(let i=-2;i<=3;i++){
      const z=i*3.65
      put('rod',0x293452,s*5.3,.56,z,.12,1.12,.12)
      put('rod',cyan,s*5.3,1.04,z,.122,.14,.122,0,0,0,true)
      glow(scene,s*5.3,1.08,z,1.4,cyan,.8)
    }
    for(let j=0;j<10;j++){
      put('box',j%2?0x2b2256:0x171f41,s*8,j*.65,-6.3,1.4,.61,5)
      put('box',j%3?cyan:0xfe4297,s*8,j*.65,-3.77,1.4,.044,.04,0,0,0,true)
    }
    const ad=new T.Mesh(new T.PlaneGeometry(2.35,6.2),new T.MeshBasicMaterial({map:signTexture(s<0?'海洋':'深海',s<0?0xff3388:cyan,true,1)}))
    ad.position.set(s*6.84,4.65,-5.86);ad.rotation.y=-s*.65;scene.add(ad)
  }
  // The display face sits at z = -8. Its silhouette expands into the real plaza.
  put('box',0x12152c,0,3.79,-8.51,11.99,7.54,.64)
  for(let s of [-1,1]){
    put('box',cyan,s*5.69,3.31,-8.11,.052,5.58,.074,0,0,0,true)
    put('box',cyan,0,3.31+s*2.78,-8.11,11.4,.043,.074,0,0,0,true)
    for(let j=0;j<5;j++)put('box',amber,s*(4.24+j*.29),6.79,-8.08,.128,.61,.06,0,0,-.39,true)
  }
  const logo=texture(1024,c=>{
    c.fillStyle='#0b1229';c.fillRect(0,0,1024,1024)
    c.fillStyle='#baffff';c.font='900 125px Arial';c.textAlign='center'
    c.scale(1,6.1);c.fillText('A B Y S S   /   0 4',512,129,989)
  })
  logo.anisotropy=12
  const title=new T.Mesh(new T.PlaneGeometry(6.9,.97),new T.MeshBasicMaterial({map:logo}))
  title.position.set(0,6.79,-8.08);scene.add(title)
  const clock={value:0}
  const water=new T.Mesh(new T.PlaneGeometry(11.32,5.49),new T.ShaderMaterial({
    uniforms:{time:clock},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float time;
    void main(){
      float x=v.x*31.+v.y*4.+time*.52;
      float l=pow(max(0.,sin(x+sin(x*.74+time*.41)*2.)*.5+.5),5.);
      vec3 c=mix(vec3(.015,.055,.21),vec3(.025,.82,.92),pow(v.y,1.73));
      c+=vec3(.13,.24,.23)*l*v.y+.045*sin(v.y*625.);
      c+=.09*(1.-length((v-.5)*1.76));
      gl_FragColor=vec4(c,1.);
    }`
  }))
  water.position.set(0,3.31,-8.15);scene.add(water)
  for(let i=0;i<160;i++){
    const x=rand()*10.8-5.4,z=rand()*6-7.88
    put('box',i%7?0x164463:0x317899,x,.019,z,.12+rand()*.65,.001,.02+rand()*.05,0,0,0,true)
  }
  finish()
  const school=group(scene,0,0,-8.117),shoal=batches(school)
  for(let i=0;i<24;i++){
    const x=rand()*2.1,y=rand()*.7
    shoal.put('leaf',0x1e7895,x,y,0,.147,.055,.004,0,0,0,true)
    shoal.put('leaf',0x1e7895,x+.119,y,0,.033,.067,.004,0,0,0,true)
  }
  shoal.finish()
  const stage=group(scene,0,0,-8),shark=reefShark(stage)
  const drops=new T.InstancedMesh(shapes.leaf,bright,340),o=new T.Object3D()
  drops.frustumCulled=false;scene.add(drops)
  const spray=Array.from({length:drops.count},(_,i)=>{
    drops.setColorAt(i,new T.Color(i%3?cyan:0xf6ffff))
    return [rand()*pi*2,rand(),rand(),rand()]
  })
  const flash=glow(scene,0,3.25,-7.75,12,0x47ffff,0)
  const rings=[0,1,2].map(()=>mesh(scene,'ring',cyan,0,3.24,-7.65,1,1,1,true))
  const smooth=T.MathUtils.smootherstep
  let last=-1
  function update(elapsed){
    const t=elapsed%13.5
    if(t<last)last=-1
    for(const [cue,sound] of [[.48,'ping'],[3.7,'ping'],[5.36,'surge'],[7.56,'snap']]){
      if(last<cue&&t>=cue)sharkEffect(sound)
    }
    last=t;clock.value=t
    school.position.x=3.2-8.4*smooth(t,0,13.5)
    school.position.y=4.36+.47*cos(t*.88)
    school.scale.x=.05+.95*sin(pi*t/13.5)
    const turn=smooth(t,2.42,4.95),charge=smooth(t,5.28,7.84),exit=smooth(t,7.63,9.47)
    const emerge=smooth(t,4.8,6.54),bite=smooth(t,5.47,7.39)*(1-smooth(t,7.74,8.16))
    const fish=shark.fish
    stage.scale.z=.018+.982*emerge
    const cruise=-1.9+4.5*smooth(t,0,3.71)
    fish.position.set(cruise*(1-turn)+.26*sin(t*2)*turn*(1-charge)+exit*1.54,
      3.26+.24*sin(2*t)*(1-charge)-1.545*charge+exit*3.44+1.14*smooth(t,7.83,8.58),
      -.07+5.32*charge+exit*7.85)
    fish.rotation.set(.195*emerge*(1-charge)-.54*exit,1.57*(1-turn)-.25*sin(pi*turn)+exit*.25,.12*sin(t*2.6)*(1-charge)+exit*.46,'YXZ')
    fish.scale.setScalar(1.08+.14*emerge)
    shark.animate(t,bite)
    // Re-form the miniature projection after the overhead pass.
    if(t>=9.47){
      stage.scale.z=.018
      fish.position.set(-1.9,3.26+.24*sin(2*(t-13.5)),0)
      fish.rotation.set(0,pi/2,.12*sin((t-13.5)*2.6))
      fish.scale.setScalar(1.08*smooth(t,10.14,13.5))
      fish.visible=t>10.15
    }else fish.visible=true
    flash.material.opacity=.68*sin(pi*smooth(t,5.22,6.65))
    rings.forEach((m,j)=>{
      const k=(t-5.31-j*.135)/.89
      m.visible=k>0&&k<1
      if(m.visible){m.scale.set(1+2*k,1+1.55*k,.19);m.position.z=-7.9+k*2}
    })
    for(let i=0;i<spray.length;i++){
      const [a,r,v,q]=spray[i]
      if(i<100){
        o.position.set(a*1.76-5.53+.05*sin(t+r),.64+(r*5.32+t*(.13+.21*v))%5.32,-8.096)
        o.scale.setScalar(.009+.024*q)
      }else{
        const k=Math.max(0,t-5.4-q*.7)
        const radius=.74+k*(.38+r*1.26)
        o.position.set(cos(a)*radius,3.2+sin(a)*radius-.54*k*k,-7.8+k*(2+v*2.9))
        o.scale.setScalar(.048*sin(pi*Math.min(1,k/3.35)))
        o.scale.z*=3.3
      }
      o.updateMatrix();drops.setMatrixAt(i,o.matrix)
    }
    drops.instanceMatrix.needsUpdate=true
  }
  return {scene,update}
}

function sharkEffect(kind){
  if(!playing||!audio||active!==3)return
  const t=audio.currentTime,ping=kind==='ping',snap=kind==='snap'
  const length=ping?1.35:snap?.55:2.67
  const envelope=audio.createGain(),osc=audio.createOscillator()
  osc.frequency.setValueAtTime(ping?842:snap?144:42,t)
  osc.frequency.exponentialRampToValueAtTime(ping?800:snap?37:104,t+length)
  osc.connect(envelope);envelope.connect(effects)
  if(!ping){
    const noise=audio.createBufferSource(),filter=audio.createBiquadFilter()
    noise.buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*length),audio.sampleRate)
    const data=noise.buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    filter.frequency.setValueAtTime(snap?4100:180,t)
    filter.frequency.exponentialRampToValueAtTime(snap?160:3600,t+length*.81)
    noise.connect(filter).connect(envelope);noise.start(t)
  }
  envelope.gain.setValueAtTime(.0001,t)
  envelope.gain.exponentialRampToValueAtTime(ping?.055:.21,t+(kind==='surge'?1.95:.016))
  envelope.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.start(t);osc.stop(t+length)
}
