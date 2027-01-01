// A 36 m stretch of river. Keep the middle of the channel clear for the viewer.
function riverBanks(put,rand,pick){
  const wood=0x8c4623
  for(let i=-17;i<=17;i++){
    const x=i*.29,y=3.48-.078*x*x,a=Math.atan(-.156*x)
    put('box',i%2?0xb96434:0x9f4f29,x,y,-10,.304,.16,1.54,0,0,a)
    for(const z of [-10.71,-9.29]){
      put('box',0x53291f,x,y-.22,z,.35,.36,.16,0,0,a)
      put('box',wood,x,y+.87,z,.36,.11,.12,0,0,a)
      if(i%3===0)put('box',wood,x,y+.4,z,.105,1.13,.11)
      if(i%6===0){
        put('box',0xffc760,x,y+1.11,z,.19,.25,.19,0,0,0,true)
        put('trunk',0x422a23,x,y+1.28,z,.19,.12,.19)
      }
    }
  }
  for(const side of [-1,1]){
    for(const z of [-10.71,-9.29]){
      for(const x of [2.85,4.7]){
        const h=3.4-.078*x*x
        put('rod',wood,x*side,h/2,z,.15,h,.15)
      }
    }
    for(let i=0;i<3;i++){
      const z=-14-i*2.6+side*.8
      put('trunk',0x4b312d,side*3.1,2,z,.32,4.8,.32,0,0,-side*.24)
      for(let j=0;j<24;j++){
        const x=rand(.35,4.8)
        put('rock',pick([0xffadba,0xf87e9c,0xffc9c1,0xe56f8b]),side*x,rand(3.55,5.1),z+rand(-1.4,1.4),rand(.5,1.35),rand(.46,.85),1,.1,rand(0,6))
      }
    }
    for(let i=0;i<105;i++){
      const z=rand(-36,0),x=side*rand(1.25,2.7),y=rand(.35,.94)
      put('rod',0x51993d,x,y/2,z,.012,y,.012)
      const c=pick([0xffab37,0xffefe4,0xb18aff,0xff6582])
      for(let j=0;j<5;j++){
        const a=j*1.257
        put('leaf',c,x+.056*cos(a),y,z+.056*sin(a),.044,.083,.03,.97,pi/2-a)
      }
      put('leaf',0xffce32,x,y+.023,z,.044,.04,.044,0,0,0,true)
    }
  }
  for(let i=0;i<46;i++){
    const z=rand(-29,-22)
    put('rock',pick([0x36434a,0x496358,0x345849]),rand(3.6,5),rand(0,3.35),z,1.48,1.65,1.12,.05,rand(0,6))
  }
  for(let i=0;i<24;i++){
    const z=-27+i*.118
    put('rod',pick([0x72ccd6,0x70b5cb,0xaaebe3]),2.26,2.05,z,.095,4.3,.105,0,0,-.265)
    put('rock',0xc7fffa,1.55,.15,z,.46,rand(.17,.45),.4)
  }
}

function riverLife(scene,updates,sun,sky,rand){
  const ambient=scene.children.find(m=>m.isHemisphereLight)
  const day=new T.Color(0xc0e8b3),dusk=new T.Color(0x293766)
  const warm=new T.Color(0xfff6d6),cool=new T.Color(0x7399db)
  const night={value:0}
  sky.material.uniforms.night=night
  sky.material.fragmentShader='uniform float night;'+sky.material.fragmentShader.replace('gl_FragColor=', 'c=mix(c,vec3(.09,.16,.34),night);gl_FragColor=')
  const shafts=group(scene)
  const flare=glow(shafts,4,5,-9,16,0xffda71)
  for(let i=0;i<13;i++){
    const ray=mesh(shafts,'rod',0xfff7ad,rand(-4,4),5,rand(-11,-3),rand(.04,.37),15,.12,true)
    ray.rotation.z=-.46
    Object.assign(ray.material,{transparent:true,opacity:.049,depthWrite:false,blending:T.AdditiveBlending})
  }
  const wrap=v=>v-36*Math.round(v/36)
  updates.push((t,eye,d)=>{
    const n=.5-.5*cos(t*pi/39)
    night.value=n*n
    scene.fog.color.copy(day).lerp(dusk,n*n)
    scene.fog.density=.077
    sun.intensity=2.5-2.2*n*n
    ambient.color.copy(warm).lerp(cool,n*n)
    ambient.intensity=1.7-.95*n*n
    shafts.position.z=wrap(d-7)-d+7
    flare.material.opacity=.82*(1-n)
    for(const m of shafts.children)if(m.isMesh)m.material.opacity=.049*(1-n)
  })

  // Batch each moving particle family into a single instanced draw.
  function swarm(type,count,colors,light,move){
    const m=new T.InstancedMesh(shapes[type],light?bright:lit,count)
    m.frustumCulled=false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const obj=new T.Object3D(),seeds=[]
    for(let i=0;i<count;i++){
      m.setColorAt(i,new T.Color(colors[i%colors.length]))
      seeds.push(rand(0,100))
    }
    scene.add(m)
    updates.push((t,eye,d)=>{
      for(let i=0;i<count;i++){
        move(obj,t,d,seeds[i],i)
        obj.updateMatrix();m.setMatrixAt(i,obj.matrix)
      }
      m.instanceMatrix.needsUpdate=true
    })
  }
  swarm('leaf',245,[0xff93aa,0xffc5cc,0xffe0cb],true,(o,t,d,r)=>{
    o.position.set(2.3*sin(r)+.72*cos(t+r),4.5-(r+.46*t)%4.5,wrap(d-17+5*cos(r*9)+.6*sin(t+r))-d)
    o.rotation.set(r+t*2,r+t,cos(t+r))
    o.scale.set(.023,.042,.008)
  })
  swarm('leaf',145,[0xf5ffff,0x9cecff],true,(o,t,d,r)=>{
    const f=(t*.68+r)%1
    o.position.set(2.69-f*1.15,4.1*(1-f),wrap(d-27+r%2.8)-d)
    o.rotation.z=-.27;o.scale.set(.029,.24,.025)
  })
  swarm('rock',90,[0xd7ffff,0xb3ebf9],true,(o,t,d,r)=>{
    const f=(r+t*.9)%1
    o.position.set(1.59-f*.83,.16+sin(f*pi)*.52,wrap(d-27+r%2.8)-d)
    o.scale.setScalar(.043*(1-f)+.014)
  })
  swarm('leaf',240,[0xffff73,0xbaff82],true,(o,t,d,r,i)=>{
    o.position.set(2*sin(r)+.37*sin(t+r),1.35+.94*cos(r*5+t*.57),wrap(d-i*.15+.5*cos(t+r))-d)
    o.scale.setScalar(.001+.018*night.value*(.6+.4*sin(r+t*2)))
  })
  swarm('ring',32,[0x80dacc],false,(o,t,d,r)=>{
    const f=(t*.45+r)%1
    o.position.set(1.1*sin(r),.012,wrap(d-r)-d)
    o.rotation.x=pi/2;o.scale.set(.43*f,.43*f,.08*(1-f))
  })
  wildlife(scene,updates)
}

function wildlife(scene,updates){
  // Kingfisher with articulated wings and swept primary feathers.
  const bird=group(scene),wings=[]
  mesh(bird,'ball',0x007b99,0,0,0,.071,.075,.15)
  mesh(bird,'ball',0xf58222,0,-.029,.026,.066,.066,.118)
  mesh(bird,'ball',0x008abb,0,.065,.107,.074,.071,.084)
  mesh(bird,'leaf',0x172739,0,.055,.229,.021,.022,.112)
  mesh(bird,'leaf',0x035582,0,.013,-.154,.062,.016,.107)
  for(const s of [-1,1]){
    mesh(bird,'ball',0xfdf2cb,s*.051,.042,.124,.018,.02,.048)
    mesh(bird,'ball',0x061c27,s*.055,.08,.154,.013,.013,.013)
    mesh(bird,'ball',0xffffff,s*.061,.085,.163,.004,.004,.004,true)
    const wing=group(bird,s*.047,.034,0)
    wings.push(wing)
    mesh(wing,'leaf',0x009db3,s*.078,0,0,.133,.022,.084)
    for(let i=0;i<6;i++){
      mesh(wing,'leaf',i%2?0x176ca8:0x143e70,s*(.186-.015*i),0,.032-.027*i,.126-.007*i,.011,.034).rotation.y=s*(.25+.11*i)
    }
  }
  updates.push((t,eye,d)=>{
    const f=t*.39-1.7
    bird.position.set(2.55*sin(f+.22),1.52+.68*sin(2*f),-d-3.78+3*cos(f))
    bird.rotation.set(-.3*cos(2*f),Math.atan2(cos(f+.22),-1.25*sin(f)),-.26*cos(f),'YXZ')
    wings[0].rotation.z=-.91*sin(t*29)
    wings[1].rotation.z=-wings[0].rotation.z
  })
  for(let i=0;i<3;i++){
    const fish=group(scene)
    mesh(fish,'ball',0xff8932,0,0,0,.06,.079,.18)
    mesh(fish,'ball',0xfff3cf,0,0,.045,.064,.082,.056)
    const tail=mesh(fish,'leaf',0xff5520,0,0,-.196,.022,.087,.098)
    for(const s of [-1,1])mesh(fish,'ball',0x17242e,s*.038,.021,.119,.013,.013,.013)
    const ripple=mesh(scene,'ring',0xb2f6ff,0,0,0,1,1,1,true)
    ripple.rotation.x=pi/2
    updates.push((t,eye,d)=>{
      const f=((t+3*i)%9)/1.32,s=i===1?-1:1
      fish.visible=f<1
      fish.position.set(s*(f*2-1),3.9*f*(1-f)-.16,-d-1.54-i*.31)
      fish.rotation.set(-Math.atan(1.95*(1-2*f)),s*pi/2,0,'YXZ')
      tail.rotation.y=.52*sin(t*34)
      ripple.visible=f>.94&&f<1.74
      ripple.position.set(.9*s,.025,fish.position.z)
      ripple.scale.set(f-.93,f-.93,.2)
    })
  }
}
