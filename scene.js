const T=THREE, pi=Math.PI, {sin,cos}=Math
const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group(); parent.add(g); g.position.set(x,y,z);return g
}
function texture(size,draw){
  const c=document.createElement('canvas');c.width=c.height=size
  draw(c.getContext('2d'),size)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const halo=texture(128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [p,a] of [[0,1],[.09,.72],[.3,.25],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
})
function glow(parent,x,y,z,size,color,opacity=1){
  const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity,depthWrite:false,blending:T.AdditiveBlending}))
  parent.add(s);s.position.set(x,y,z);s.scale.setScalar(size);return s
}
const shapes={
  box:new T.BoxGeometry(),rock:new T.DodecahedronGeometry(1),leaf:new T.OctahedronGeometry(),
  trunk:new T.CylinderGeometry(.64,1,1,8),rod:new T.CylinderGeometry(1,1,1,10),
  ring:new T.TorusGeometry(1,.05,6,32),ball:new T.SphereGeometry(1,16,10)
}
const lit=new T.MeshLambertMaterial({flatShading:true}), bright=new T.MeshBasicMaterial()
function mesh(parent,type,color,x,y,z,w,h,d,light=false){
  const m=new T.Mesh(shapes[type],(light?bright:lit).clone())
  m.material.color.set(color);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
}
// Group static scenery by geometry and material so each batch needs one draw call.
function batches(scene){
  const lists={},o=new T.Object3D()
  function put(type,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,light=false){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix()
    const key=type+light
    const list=lists[key]??={type,light,items:[]}
    list.items.push([o.matrix.clone(),new T.Color(color)])
  }
  function finish(){
    for(const {type,light,items} of Object.values(lists)){
      const m=new T.InstancedMesh(shapes[type],light?bright:lit,items.length)
      items.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)})
      scene.add(m)
    }
  }
  return {put,finish}
}
function world(city){
  let seed=city?233:530
  const rand=(a=0,b=1)=>a+(b-a)*((seed=seed*16807%2147483647)/2147483647)
  const pick=a=>a[Math.floor(rand(0,a.length))]
  const scene=new T.Scene(), {put,finish}=batches(scene),updates=[]
  scene.fog=new T.FogExp2(city?0x79528a:0xc0e8b3,city?.009:.059)
  scene.add(new T.HemisphereLight(city?0xbccaff:0xfff6d6,city?0x91417b:0x74ae99,city?1.4:1.65))
  const sun=new T.DirectionalLight(city?0xff9066:0xffefae,city?2:2.4)
  sun.position.set(5,8,-6);scene.add(sun)
  const sky=new T.Mesh(new T.SphereGeometry(240,40,36),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;void main(){float y=normalize(v).y;
    vec3 c=${city?'mix(vec3(1.,.47,.39),vec3(.32,.21,.56),smoothstep(-.08,.25,y))':'mix(vec3(1.,1.,.78),vec3(.28,.76,.84),smoothstep(0.,.8,y))'};
    gl_FragColor=vec4(mix(c,vec3(.035,.06,.21),smoothstep(.21,.74,y)*${city?'1.':'0.'}),1.);}`
  }));scene.add(sky)
  if(city) metropolis()
  else forest()
  finish()
  if(!city){
    // Repeat the river beyond the fog. Share static instance buffers across tiles.
    for(const m of scene.children.slice().filter(o=>o.isInstancedMesh)){
      for(const offset of [-36,36]){
        const copy=new T.InstancedMesh(m.geometry,m.material,0)
        copy.count=m.count;copy.instanceMatrix=m.instanceMatrix;copy.instanceColor=m.instanceColor
        copy.position.z=offset;scene.add(copy)
        updates.push((t,eye,d)=>copy.visible=offset>0?d<33:d>3)
      }
    }
    riverLife(scene,updates,sun,sky,rand)
  }
  const dots=new Float32Array((city?320:600)*3)
  for(let i=0;i<dots.length;i+=3){dots[i]=rand(-7,7);dots[i+1]=rand(0,8);dots[i+2]=rand(-8,6)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(dots,3))
  const dust=new T.Points(geo,new T.PointsMaterial({map:halo,size:city?.038:.058,color:city?0xaddfff:0xffed87,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(dust)
  return {scene,update(t,eye,distance){
    dust.position.set(.35*sin(t*.38),.36*sin(t*.5),.3*cos(t*.5)-distance)
    updates.forEach(f=>f(t,eye,distance))
  }}
  function forest(){
    mesh(scene,'box',0x207f78,0,-.12,-18,132,.2,148)
    for(let i=0;i<850;i++){
      const x=rand(-5,5),z=rand(-36,0)
      put('leaf',pick([0x66bfb0,0x308888,0x9fe1ba,0x236564]),x,0,z,rand(.03,.52),.004,rand(.01,.07),0,rand(-.15,.15),0,true)
    }
    const greens=[0x518a28,0x70ae30,0x315f22,0x91bf33,0x277049]
    function fern(x,y,z,r){
      for(let j=0;j<10;j++){
        const a=j*2.4,l=r*rand(.5,1.15),b=rand(.35,1.3)
        put('leaf',pick(greens),x+l*sin(a)*sin(b),y+l*cos(b),z+l*cos(a)*sin(b),l*.19,l,l*.055,b,a)
      }
    }
    for(let side of [-1,1]){
      for(let i=0;i<75;i++){
        const z=rand(-36,0),x=side*(3.7+rand(-.6,.7))+.46*sin(z*pi/6)
        put('rock',pick(greens),x+side*2,-.38,z,4,rand(.8,1.55),3)
        for(let j=0;j<3;j++){
          const r=rand(.12,.74),xx=x-side*rand(.7,1.85),zz=z+rand(-1,1)
          put('rock',pick([0x3f5654,0x53645d,0x354645]),xx,.02,zz,r,r*.81,r*.8,.1,rand(0,6))
          if(j===0)put('rock',0x64942c,xx,r*.53,zz,r*.87,r*.33,r*.74)
          if(j<2)fern(xx,r*.53,zz,rand(.1,.48))
        }
      }
    }
    for(let i=0;i<154;i++){
      const x=i<2?[-3.1,3.6][i]:pick([-1,1])*rand(3.2,19),z=i<2?-3.8:rand(-36,0)
      const r=i<2?.66:rand(.14,.73),h=rand(8,18)
      put('trunk',pick([0x43302a,0x49382b,0x362b27,0x584331]),x,h/2,z,r,h,r,0,0,rand(-.055,.055))
      if(Math.abs(x)>10)continue
      for(let j=0;j<6;j++){
        const a=j*1.047
        put('trunk',0x392d23,x+r*.95*sin(a),.83,z+r*.95*cos(a),r*.43,2.6,r*.44,-.53,a)
      }
      for(let j=0;j<5;j++){
        const a=rand(0,6.28),y=rand(4.8,10)
        put('trunk',0x463328,x+sin(a),y-.88,z+cos(a),r*.36,3.4,r*.36,.91,a)
        put('rock',pick(greens),x+sin(a)*2,y,z+cos(a)*2,rand(1,3),rand(.7,1.7),2,.2,a)
      }
    }
    riverBanks(put,rand,pick)
    for(let i=0;i<190;i++){
      const x=pick([-1,1])*rand(.48,1.8),z=rand(-36,0)
      put('rod',pick(greens),x,.01,z,.14,.014,.14)
      if(i%5===0)for(let j=0;j<7;j++)put('leaf',0xffbace,x+.05*sin(j),.06,z+.05*cos(j),.035,.088,.028,.86,j)
    }
    for(let side of [-1,1])for(let j=0;j<23;j++){
      const x=side*rand(.93,1.8),z=rand(-1.55,.2)
      put('rock',0x235539,x,.32,z,.55,.58,.52)
      fern(x,.76,z,rand(.18,.52))
    }
    const companions=group(scene)
    updates.push((t,eye,d)=>companions.position.z=-d)
    butterfly(companions,updates,1)
    butterfly(companions,updates,.45)
  }

  function metropolis(){
    const lights=[0x76efff,0xfc559a,0xffbd71,0xaf89ff]
    const moon=mesh(scene,'ball',0xffda9f,-8,47,-145,13,13,13,true)
    moon.material.fog=false
    glow(scene,-8,47,-145,72,0xff9362)
    for(let i=-12;i<=12;i++){
      const y=8+7*sin(i*7.4)
      put('box',0x413058,i*4,y-29,-108,3.8,58,4)
      put('box',0xff7799,i*4,y,-108,3.8,.25,4,0,0,0,true)
    }
    for(let i=0;i<380;i++){
      const x=rand(-98,98),z=rand(-98,98)
      if(Math.abs(x)<8||Math.abs(z)<7)continue
      const w=rand(3,8),y=rand(-19,Math.min(42,Math.hypot(x,z)*.6)),c=pick(lights)
      put('box',pick([0x121831,0x202340,0x131035,0x243055]),x,y/2-21,z,w,y+42,w)
      put('box',c,x,y,z,w+.08,.17,w+.08,0,0,0,true)
      if(i%3===0){
        put('box',c,x-Math.sign(x)*w*.5,y/2-18,z-Math.sign(z)*w*.5,.085,y+36,.085,0,0,0,true)
        glow(scene,x,y+.15,z,4,c,.56)
      }
      if(i%4===0){
        put('rod',0x303249,x,y+2,z,.08,4,.08)
        put('ball',0xff354a,x,y+4,z,.18,.18,.18,0,0,0,true)
      }
      const step=Math.hypot(x,z)<48?1.2:3.5
      for(let k=y-1;k>-39;k-=step){
        for(let j of [-1,0,1]){
          if(rand()<.48)put('box',rand()>.6?c:0xfbe4b8,x+j*w*.29,k,z-Math.sign(z)*w*.501,w*.21,.36,.05,0,0,0,true)
          if(rand()<.42)put('box',rand()>.6?c:0x84bcee,x-Math.sign(x)*w*.501,k,z+j*w*.29,.05,.35,w*.22,0,0,0,true)
        }
      }
    }
    put('box',0x111931,0,-42,0,220,1,220)
    for(let i=-3;i<=3;i++){
      put('box',0xffbd61,i*1.65,-41.4,0,.08,.03,200,0,0,0,true)
      put('box',0xffbd61,0,-41.4,i*1.65,200,.03,.08,0,0,0,true)
    }
    put('box',0x192239,0,-1,0,8,2,6)
    for(let i=0;i<4;i++){
      const a=i*pi/2,len=i%2?3:4,r=i%2?4:3
      for(let j=-len;j<=len;j++)put('rod',0x13203a,r*sin(a)+j*cos(a),.48,r*cos(a)-j*sin(a),.045,.96,.045)
      for(let y of [.12,.94,1])put('box',y===.94?0x62ecff:0x243053,r*sin(a),y,r*cos(a),len*2,.058,.1,0,a,0,true)
    }
    for(let i=0;i<38;i++){
      const car=group(scene,rand(-4,4),rand(-39,-8),0),dir=Math.sign(car.position.x)
      mesh(car,'box',0x293557,0,0,0,.86,.5,2)
      mesh(car,'box',dir>0?0xbaffff:0xff3555,0,.24,0,.79,.12,1.85,true)
      updates.push(t=>car.position.z=dir*((i*23+t*11)%130-65))
    }
    const drone=group(scene),props=[]
    mesh(drone,'ball',0xe4ecff,0,0,0,.128,.085,.095)
    mesh(drone,'ball',0x070e23,0,0,.046,.112,.063,.074)
    for(const s of [-1,1]){
      mesh(drone,'ball',0x52ffff,s*.04,.007,.115,.013,.021,.008,true)
      glow(drone,s*.04,.007,.126,.105,0x00ffff,.62)
      for(const d of [-1,1]){
        mesh(drone,'box',0x21283a,s*.09,0,d*.048,.21,.022,.03).rotation.y=-s*d*.5
        const motor=group(drone,s*.183,0,d*.1)
        mesh(motor,'rod',0x253357,0,.014,0,.029,.055,.029)
        mesh(motor,'ring',0x65fcff,0,.05,0,.091,.091,.091,true).rotation.x=pi/2
        props.push(mesh(motor,'leaf',0x8196bb,0,.05,0,.086,.006,.014))
      }
    }
    updates.push((t,eye)=>{
      drone.position.set(.38*sin(t*.82+.35),eye+.11*sin(2*t),-.82-4*Math.pow(.5-.5*cos(.68*t),2))
      drone.rotation.set(.08*sin(t),-.4*sin(t*.82),.14*cos(t*.82))
      props.forEach(p=>p.rotation.y=t*39)
    })
  }
}
function butterfly(scene,updates,size){
  const big=size===1,g=group(scene),wings=[]
  const tex=texture(512,c=>{
    c.fillStyle='#201420'
    c.beginPath();c.moveTo(0,292);c.bezierCurveTo(41,130,323,4,465,12)
    c.bezierCurveTo(555,16,461,212,307,294)
    c.bezierCurveTo(404,416,213,533,112,484);c.quadraticCurveTo(40,456,0,292);c.fill()
    const grad=c.createLinearGradient(30,310,411,35)
    grad.addColorStop(0,big?'#d83c09':'#1546aa');grad.addColorStop(.62,big?'#ff9c11':'#24daff');grad.addColorStop(1,big?'#ffe789':'#cfffff')
    c.fillStyle=grad;c.lineWidth=8;c.strokeStyle='#271423'
    for(const [x,y,u,v] of [[85,176,339,53],[339,53,389,104],[389,104,383,161],[383,161,345,212],[345,212,290,266],[290,266,207,289],[284,304,303,362],[303,362,267,419],[267,419,204,453],[204,453,140,450],[140,450,82,413]]){
      c.beginPath();c.moveTo(18,296);c.quadraticCurveTo(x*.63,(y+296)*.5-12,x,y);c.quadraticCurveTo((x+u)*.55,(y+v)*.5,u,v);c.closePath();c.fill();c.stroke()
    }
    c.fillStyle='#fff4ca'
    for(let i=0;i<13;i++){
      for(const [x,y] of [[473-i*i*1.18,39+i*20],[336-i*i*1.55,331+i*24-i*i*1.04]]){
        c.beginPath();c.arc(x,y,i%2?5:8,0,pi*2);c.fill()
      }
    }
  })
  for(const s of [-1,1]){
    const pivot=group(g);wings.push(pivot)
    const w=new T.Mesh(new T.PlaneGeometry(.134,.14),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,alphaTest:.42}))
    w.position.set(s*.067,.01,0);w.scale.x=s;pivot.add(w)
    mesh(g,'rod',0x18131d,s*.009,.042,0,.001,.043,.001).rotation.z=-s*.44
  }
  mesh(g,'ball',0x201520,0,-.006,0,.006,.045,.006)
  g.scale.setScalar(size)
  updates.push((t,eye)=>{
    const f=t*.73
    const away=T.MathUtils.smoothstep(.5-.5*cos(t*.31),.25,.87)
    g.position.set(big?.32*sin(f+.36):-.69+.22*cos(t),eye+(big?.092*sin(t*1.7)+.016:.16+.22*sin(t)),big?-.59-1.55*Math.pow(.5-.5*cos(f),2):-1.68+.51*sin(t))
    g.position.x+=away*(big?1.35:-.73)
    g.position.z-=away*1.5
    g.rotation.set(-.48+.2*sin(t),-.42*cos(f),-.33+.4*sin(f))
    wings[0].rotation.y=.47+.57*sin(t*12*size)
    wings[1].rotation.y=-wings[0].rotation.y
  })
}
