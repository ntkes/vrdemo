// Render a separate focus band in each eye's viewport, including asymmetric XR views.
function miniature(){
  const pass=new T.Scene(),size=new T.Vector2()
  const target=new T.WebGLRenderTarget(1,1,{samples:2})
  const uniforms={source:{value:target.texture},resolution:{value:size},bounds:{value:new T.Vector4()},amount:{value:1}}
  const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D source;
    uniform vec2 resolution;
    uniform vec4 bounds;
    uniform float amount;
    void main(){
      vec2 pixel=gl_FragCoord.xy;
      vec2 uv=(pixel-bounds.xy)/bounds.zw;
      float blur=smoothstep(.105,.49,abs(uv.y-.485+.065*(uv.x-.5)));
      vec3 col=texture2D(source,pixel/resolution).rgb;
      if(blur>.015){
        vec2 stepDir=vec2(1.,0.);
        int taps=amount<.5?8:16;
        for(int i=1;i<=taps;i++){
          stepDir=mat2(-.737,.676,-.676,-.737)*stepDir;
          vec2 q=pixel+stepDir*sqrt(float(i))*.0027*bounds.w*blur*amount;
          col+=texture2D(source,clamp(q,bounds.xy+.5,bounds.xy+bounds.zw-.5)/resolution).rgb;
        }
        col/=float(taps+1);
      }
      col=mix(vec3(dot(col,vec3(.21,.72,.07))),col,1.1);
      gl_FragColor=vec4(max(col,vec3(0.)),1.);
      #include <colorspace_fragment>
    }`})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  quad.frustumCulled=false;pass.add(quad)
  quad.onBeforeRender=(r,s,cam)=>{
    if(cam.viewport)uniforms.bounds.value.copy(cam.viewport)
    else uniforms.bounds.value.set(0,0,size.x,size.y)
    mat.uniformsNeedUpdate=true
  }
  function draw(renderer,camera,scene){
    const previous=renderer.getRenderTarget()
    if(previous)size.set(previous.width,previous.height)
    else renderer.getDrawingBufferSize(size)
    target.setSize(size.x,size.y)
    uniforms.amount.value=renderer.xr.isPresenting?.36:.82
    renderer.setRenderTarget(target)
    try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(previous)}
    renderer.render(pass,camera)
  }
  draw.release=()=>target.setSize(1,1)
  return draw
}

// Procedural one-shots use the same audio switch as forest and city.
function toySound(type,x,strength=1){
  if(!playing||active!==2||!audio)return
  const [from,to,length,level,wave]={
    bounce:[265,73,.145,.16,'sine'],clack:[790,194,.065,.07,'triangle'],
    whirr:[61,192,1.62,.065,'sawtooth'],chirp:[570,1170,.18,.048,'sine']
  }[type]
  const t=audio.currentTime,osc=audio.createOscillator(),env=audio.createGain(),pan=audio.createStereoPanner()
  const detune=.94+.12*Math.random()
  osc.type=wave;osc.frequency.setValueAtTime(from*detune,t)
  osc.frequency.exponentialRampToValueAtTime(to*detune,t+length*.68)
  if(type==='whirr')osc.frequency.exponentialRampToValueAtTime(54,t+length)
  env.gain.setValueAtTime(.0001,t)
  env.gain.exponentialRampToValueAtTime(level*strength,t+(type==='whirr'?.86:.009))
  env.gain.exponentialRampToValueAtTime(.0001,t+length)
  pan.pan.value=T.MathUtils.clamp(x,-1,1)
  if(type==='whirr')pan.pan.linearRampToValueAtTime(-pan.pan.value,t+length)
  osc.connect(env).connect(pan).connect(effects)
  osc.start(t);osc.stop(t+length)
}

function playroom(){
  const scene=new T.Scene(),focus=miniature(),{put,finish}=batches(scene)
  const red=0xe84232,yellow=0xffb51d,blue=0x228dc2,mint=0x2ab69b,cream=0xffefd0,ink=0x272338,wood=0xcd8650
  const palette=[red,yellow,blue,mint,cream,0xf57967]
  let seed=7897
  function rand(a,b){seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
  const color=()=>palette[Math.floor(rand(0,palette.length))]
  const box=(c,x,y,z,w,h,d,a=0)=>put('box',c,x,y,z,w,h,d,0,a)
  const oval=(g,c,x,y,z,w,h,d)=>{
    const m=mesh(g,'ball',c,x,y,z,w,h,d)
    m.material.flatShading=false;return m
  }
  const shadeTex=texture(128,c=>{
    const grad=c.createRadialGradient(64,64,1,64,64,64)
    grad.addColorStop(0,'#381022cc');grad.addColorStop(.54,'#38102271');grad.addColorStop(1,'#38102200')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  const shadeMat=new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false})
  const planeGeo=new T.PlaneGeometry(1,1)
  function shade(x,z,w,d){
    const m=new T.Mesh(planeGeo,shadeMat);m.position.set(x,.016,z);m.rotation.x=-pi/2;m.scale.set(w,d,1);scene.add(m);return m
  }
  scene.add(new T.HemisphereLight(0xfff4e3,0xffc199,1.74))
  const sun=new T.DirectionalLight(0xffeed4,2.03);sun.position.set(-4,5,2);scene.add(sun)
  const fill=new T.DirectionalLight(0xb5dbff,.79);fill.position.set(3,1,-2);scene.add(fill)
  // Oak floor, painted wainscoting, and a braided rug.
  for(let j=-16;j<=16;j++)box(j%2?0xe8ad73:0xe1a16a,0,-.036,j*.244,8,.07,.242)
  for(let j=0;j<4;j++){
    const a=j*pi/2,x=3.65*sin(a),z=3.65*cos(a)
    box(0x83c9c4,x,1.8,z,7.5,3.6,.1,a)
    box(0x427b90,x*.988,.44,z*.988,7.5,.88,.1,a)
    box(cream,x*.98,.9,z*.98,7.5,.08,.15,a)
    for(let k=-10;k<=10;k++)box(0x59949f,x*.971+k*.34*cos(a),.44,z*.971-k*.34*sin(a),.044,.88,.04,a)
  }
  box(cream,0,3.65,0,7.6,.12,7.6)
  for(const [i,c] of [cream,red,cream,yellow,cream,mint,0x146584,0x287991].entries()){
    put('rod',c,0,.001+i*.0015,-.61,2.21-i*.083,.002,2.21-i*.083)
  }
  // Daylight window, curtains and a bed with a folded duvet.
  box(cream,-1.56,1.92,-3.46,2.35,2.37,.18)
  put('box',0xfff7db,-1.56,1.92,-3.35,2.17,2.21,.05,0,0,0,true)
  box(cream,-1.56,1.92,-3.3,.07,2.2,.07);box(cream,-1.56,1.92,-3.3,2.2,.07,.07)
  for(let s of [-1,1])for(let i=0;i<5;i++)put('rod',i%2?yellow:0xe88938,-1.56+s*(.94+.102*i),1.89,-3.17,.093,2.62,.08)
  glow(scene,-1.56,2.05,-3,4.8,0xffdc91,.73)
  box(wood,-2.4,.29,-2.31,1.78,.44,2.23)
  box(cream,-2.4,.58,-2.31,1.83,.25,2.26)
  box(0xf1735c,-2.4,.73,-1.98,1.85,.15,1.65)
  for(let k=0;k<7;k++)box(0xffb172,-2.4,.81,-1.27-k*.23,1.86,.014,.048)
  oval(scene,cream,-2.4,.84,-3,.72,.19,.31)
  // Cubby shelves full of books, baskets and painted wooden houses.
  for(let row=0;row<4;row++){
    box(wood,1.78,.12+row*.54,-3.12,2.87,.085,.74)
    if(row===3)break
    for(let j=0;j<5;j++){
      const x=.39+j*.69
      box(wood,x,.39+row*.54,-3.12,.07,.56,.72)
      if(j===4)continue
      if((row+j)%3===0){
        box(color(),x+.35,.33+row*.54,-3.06,.56,.32,.57)
        box(cream,x+.35,.38+row*.54,-2.766,.15,.048,.01)
      }else for(let k=0;k<6;k++){
        const h=rand(.23,.43)
        box(color(),x+.105+k*.097,.16+row*.54+h/2,-3.04,.086,h,.41)
        box(cream,x+.105+k*.097,.23+row*.54,-2.831,.088,.026,.018)
      }
    }
  }
  for(let j=0;j<12;j++){
    const x=-3.2+j*.57,y=2.66+.4*cos(x*1.4)
    box(cream,x,y,-3.03,.62,.02,.022)
    put('leaf',color(),x,y-.17,-3.01,.224,.245,.044)
  }
  for(let j=0;j<5;j++){
    const x=.73+j*.51
    box(color(),x,1.99,-3.08,.42,.4,.43)
    put('box',red,x,2.22,-3.08,.32,.32,.44,0,0,pi/4)
    box(cream,x,2,-2.859,.145,.167,.03)
  }
  // Storage chest on the opposite wall and a scattering of blocks all around.
  box(wood,.4,.36,2.94,2,.72,1)
  box(yellow,.4,.76,2.94,2.12,.12,1.06)
  for(let i=0;i<92;i++){
    const x=rand(-3.18,3.18),z=rand(-2.56,2.36),w=rand(.082,.21)
    if((x<-.42&&x> -1.42&&z<-.55&&z> -2.22)||(x>.42&&x<1.47&&z<-.91&&z> -2.25))continue
    if((Math.abs(x)<.78&&z<.67&&z>-1.52)||(x< -1.4&&z< -1.06))continue
    const c=color()
    if(i%2===0)shade(x,z,w*2.35,w*1.8)
    if(i%4===0)put('ball',c,x,w*.55,z,w*.55,w*.55,w*.55)
    else box(c,x,w/2+.013,z,w,w,w,rand(0,pi))
  }
  finish()

  const bear=group(scene,-.97,0,-1.84),fur=0xc27841,paw=0xffc887
  bear.rotation.y=.38;bear.scale.setScalar(.87)
  shade(-.97,-1.84,1.52,.85)
  oval(bear,fur,0,.42,0,.37,.418,.3)
  oval(bear,paw,0,.39,.179,.26,.292,.15)
  oval(bear,fur,0,.92,0,.421,.39,.339)
  for(const s of [-1,1]){
    oval(bear,fur,s*.318,1.195,0,.168,.177,.119)
    oval(bear,paw,s*.318,1.195,.078,.097,.109,.057)
    oval(bear,ink,s*.146,.97,.311,.036,.043,.024)
    oval(bear,cream,s*.146-.009,.989,.332,.009,.009,.006)
    oval(bear,fur,s*.355,.507,.058,.141,.25,.16).rotation.z=s*.53
    oval(bear,fur,s*.278,.194,.243,.19,.206,.241)
    oval(bear,paw,s*.278,.191,.432,.132,.145,.056)
    oval(bear,red,s*.082,.61,.259,.099,.058,.046).rotation.z=s*.36
  }
  oval(bear,paw,0,.819,.312,.18,.133,.083)
  oval(bear,ink,0,.858,.388,.066,.042,.033)
  oval(bear,red,0,.614,.3,.045,.045,.038)
  function cube(letter,c,x,y,z,a){
    const m=mesh(scene,'box',c,x,y,z,.227,.227,.227);m.rotation.y=a
    const tex=texture(128,ctx=>{
      ctx.fillStyle='#fff1cf';ctx.fillRect(0,0,128,128)
      ctx.strokeStyle=ctx.fillStyle='#'+c.toString(16).padStart(6,'0');ctx.lineWidth=7
      ctx.strokeRect(6,6,116,116)
      ctx.textAlign='center';ctx.font='bold 92px Arial';ctx.fillText(letter,64,96)
    })
    const face=new T.Mesh(planeGeo,new T.MeshBasicMaterial({map:tex}))
    face.position.z=.504;face.scale.set(.95,.95,1);m.add(face)
    if(y<.2)shade(x,z,.53,.39)
  }
  cube('A',red,.61,.13,-1.32,-.29);cube('B',blue,.61,.357,-1.32,-.17)
  cube('C',mint,.62,.584,-1.32,-.47);cube('3',yellow,.85,.13,-1.13,-.7)
  cube('1',mint,-.48,.13,-.83,.28)
  cube('2',blue,-.71,.13,-.56,.89)
  // Toy locomotive and two wagons.
  const train=group(scene,-1.06,0,-.93)
  train.rotation.y=-.74
  for(let k=0;k<3;k++){
    const x=-k*.37
    mesh(train,'box',k?mint:red,x,.105,0,.35,.085,.22)
    mesh(train,'box',k?yellow:blue,x-.067,.225,0,.17,.177,.194)
    for(let s of [-1,1])for(let side of [-1,1]){
      mesh(train,'rod',ink,x+s*.103,.078,side*.105,.064,.036,.064).rotation.x=pi/2
      mesh(train,'rod',yellow,x+s*.103,.078,side*.128,.026,.012,.026).rotation.x=pi/2
    }
  }
  mesh(train,'rod',red,.09,.206,0,.075,.187,.075).rotation.z=pi/2
  mesh(train,'rod',ink,.137,.295,0,.036,.116,.036)
  mesh(train,'box',yellow,-.069,.329,0,.215,.047,.24)
  // Stacking rings on a wooden spindle.
  shade(1.14,-1.86,.91,.58)
  mesh(scene,'rod',wood,1.14,.4,-1.86,.047,.78,.047)
  for(let i=0;i<5;i++){
    const r=.252-i*.032
    const ring=new T.Mesh(new T.TorusGeometry(r,.058,10,32),new T.MeshPhongMaterial({color:[red,yellow,mint,blue,0xef77ac][i]}))
    ring.position.set(1.14,.08+i*.113,-1.86);ring.rotation.x=pi/2;scene.add(ring)
  }
  oval(scene,yellow,1.14,.73,-1.86,.086,.086,.086)
  // Propeller plane, sprung rubber ball, and clockwork robot.
  const plane=group(scene),blade=group(plane,0,0,.247)
  oval(plane,yellow,0,0,0,.068,.072,.236)
  oval(plane,red,0,0,.193,.075,.077,.061)
  oval(plane,blue,0,.049,.019,.05,.052,.081)
  oval(plane,red,0,.058,-.19,.017,.091,.059)
  oval(plane,red,0,.01,-.178,.13,.017,.046)
  oval(blade,ink,0,0,0,.018,.143,.01);oval(blade,cream,0,0,.018,.026,.026,.025)
  for(const s of [-1,1]){
    oval(plane,red,0,s*.083,0,.342,.017,.083)
    mesh(plane,'rod',yellow,s*.218,0,0,.008,.17,.008)
    mesh(plane,'rod',ink,s*.062,-.105,.081,.033,.027,.033).rotation.z=pi/2
  }
  const planeShadow=shade(0,0,.78,.42)
  const bot=group(scene),legs=[],arms=[]
  mesh(bot,'box',mint,0,.189,0,.175,.162,.118)
  mesh(bot,'box',blue,0,.344,0,.236,.134,.15)
  mesh(bot,'box',ink,0,.352,.078,.201,.083,.009)
  mesh(bot,'rod',ink,0,.44,0,.008,.074,.008)
  oval(bot,red,0,.481,0,.022,.022,.022)
  for(const s of [-1,1]){
    mesh(bot,'ball',cream,s*.047,.35,.084,.018,.024,.009,true)
    arms.push(oval(bot,yellow,s*.114,.194,0,.035,.085,.037))
    legs.push(mesh(bot,'box',red,s*.053,.075,0,.071,.113,.116))
  }
  const botShadow=shade(0,0,.42,.24)
  const ball=group(scene)
  oval(ball,red,0,0,0,.102,.102,.102)
  for(let k=0;k<3;k++)mesh(ball,'ring',cream,0,0,0,.101,.101,.101).rotation.y=k*pi/3
  const ballShadow=shade(0,0,.294,.21)
  const random=(a,b)=>a+Math.random()*(b-a)
  const pos=new T.Vector3(),start=new T.Vector3(),end=new T.Vector3()
  let travel,wait,span,clock,side,passTime,cycle,bank,ballSide,leap,botJump
  let steps,stepTime,direction,rest,walkX
  const path=new T.CatmullRomCurve3([])
  const tangent=new T.Vector3()
  function planPass(first){
    clock=0
    side=first?1:Math.random()<.5?-1:1
    bank=first?.26:random(.12,.49)
    passTime=first?1.48:random(1.3,2.18)
    cycle=passTime+random(5.85,7.8)
    ballSide=Math.random()<.5?1:-1
    leap=passTime+random(1.55,2.05)
    botJump=leap+random(2.05,2.54)
    // Use room coordinates for the return loop and rig-relative points for the flyby.
    path.points=Array.from({length:10},()=>new T.Vector3())
    const p=path.points
    p[0].set(0,1.62,-2.72)
    p[1].set(-side*.39,1.04,-1.72)
    p[6].set(side*1.18,1.76,1.55)
    p[7].set(side*2.54,2.33,.54)
    p[8].set(side*1.95,2.18,-2.21)
    p[9].copy(p[0])
  }
  function reset(){
    pos.set(0,.61,.32);travel=0;wait=2;span=0
    planPass(true)
    ball.position.set(.27,.116,-.72);steps=0;stepTime=0;rest=.79
    walkX=-.12;bot.position.set(walkX,0,-1.256)
  }
  function update(dt,rig,moving){
    if(moving){
      wait-=dt
      if(wait<=0&&travel>=span){
        start.copy(pos)
        end.set(random(-.36,.36),random(.41,.81),random(.08,.55))
        travel=0;span=random(4,8);wait=span+random(1.5,4)
      }
      if(travel<span){
        travel=Math.min(span,travel+dt)
        pos.lerpVectors(start,end,T.MathUtils.smootherstep(travel/span,0,1))
      }
    }
    rig.position.copy(pos)
    clock+=dt
    if(clock>=cycle)planPass(false)
    const phase=clock-passTime
    const crossed=time=>clock>=time&&clock-dt<time
    const ease=(v,a,b)=>T.MathUtils.smootherstep(v,a,b)
    const p=path.points
    p[2].set(pos.x-side*.17,pos.y+.04,pos.z-1.23)
    p[3].set(pos.x+side*.035,pos.y-.036,pos.z-.83)
    p[4].set(pos.x+side*.19,pos.y+.18,pos.z-.62)
    p[5].set(pos.x+side*.63,pos.y+.79,pos.z+.12)
    // Accelerate toward the viewer, linger for a beat, then peel away overhead.
    const key=phase<0?3*clock/passTime:
      phase<.38?3+phase/.38:phase<1.18?4+2*(phase-.38)/.8:
      6+3*(phase-1.18)/(cycle-passTime-1.18)
    path.getPoint(key/9,plane.position)
    path.getTangent(key/9,tangent)
    const rush=ease(phase,-1.1,-.04)*(1-ease(phase,.18,1.22))
    plane.scale.setScalar(1+rush*.71)
    const lift=ease(phase,.03,.69)
    const turn=ease(key,0,.6)*(1-ease(key,8.4,9))
    plane.rotation.set(-Math.asin(tangent.y)*(1-rush*(1-lift))*turn,Math.atan2(tangent.x,tangent.z)*(1-.77*rush*(1-lift))*turn,
      side*turn*(bank*cos(phase*3)+.78*lift*(1-ease(phase,.79,1.8))),'YXZ')
    blade.rotation.z+=dt*(26+23*rush)
    planeShadow.position.set(plane.position.x,.016,plane.position.z)
    planeShadow.scale.set(.78+rush*.64,.42+rush*.3,1)
    if(crossed(passTime-.72))toySound('whirr',-side)

    // A giant elastic bounce stops short of the lens and ricochets back to the rug.
    const u=(clock-leap)/1.36
    const arc=Math.max(0,1-(2*u-1)**2)
    const swell=arc*arc
    const recoil=Math.max(0,u-1)
    const after=recoil<.44?.32*sin(pi*recoil/.44):recoil<.65?.105*sin(pi*(recoil-.44)/.21):0
    const squash=.21*Math.exp(-Math.pow((u-1)*27,2))
    const scale=1+1.62*swell
    ball.scale.set(scale+squash,scale-squash,scale+squash)
    ball.position.set(.27*(1-arc)+arc*(pos.x+ballSide*(u-.5)*1.1),
      .116+arc*(pos.y-.145)+after,-.72+swell*(pos.z+.155))
    ball.rotation.x-=dt*(1+arc*13);ball.rotation.z+=dt*ballSide*arc*6
    ballShadow.position.set(ball.position.x,.016,ball.position.z)
    ballShadow.scale.set(.294+.38*swell,.21+.23*swell,1)
    for(const f of [0,1,1.44,1.65])if(crossed(leap+1.36*f))toySound('bounce',ball.position.x,f>1?.46:1.35)
    rest-=dt
    if(rest<=0&&steps===0){
      direction=walkX>0?-1:1
      steps=Math.floor(random(3,8));stepTime=0
      toySound('chirp',bot.position.x)
    }
    if(steps){
      stepTime+=dt*3.8
      bot.rotation.y=direction*.66;walkX+=direction*.215*dt
      bot.rotation.z=.106*sin(stepTime*pi)*(steps%2?1:-1)
      for(let i=0;i<2;i++){
        legs[i].position.y=.075+(steps%2===i?.036:0)*sin(stepTime*pi)
        arms[i].rotation.z=(i?1:-1)*(.45+.4*sin(stepTime*pi))
      }
      if(stepTime>=1){
        stepTime=0;toySound('clack',bot.position.x);steps--
        if(!steps){rest=random(1.2,4.5);bot.rotation.y=bot.rotation.z=0}
      }
    }
    // The robot springs forward for a close look, independently of its walking gait.
    const peek=ease(clock,botJump,botJump+.49)*(1-ease(clock,botJump+.91,botJump+1.55))
    if(crossed(botJump))toySound('chirp',bot.position.x)
    if(crossed(botJump+1.55))toySound('clack',bot.position.x)
    bot.position.x=T.MathUtils.lerp(walkX,pos.x-.084*ballSide,peek)
    bot.scale.setScalar(1+peek*.8)
    bot.position.z=-1.256+peek*(pos.z+.676)
    bot.position.y=peek*Math.max(0,pos.y-.66)+.15*sin(peek*pi)
    bot.rotation.y*=1-peek
    botShadow.position.set(bot.position.x,.016,bot.position.z)
  }
  return {scene,reset,update,release:focus.release,render:(renderer,camera)=>focus(renderer,camera,scene)}
}
