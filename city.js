// A straight flight lane. Recycle each block independently in the distance.
function neonCity(scene,updates,rand,pick){
  const cyan=0x38faff,pink=0xff3185,gold=0xffb537,violet=0xa575ff
  const colors=[cyan,pink,gold,violet]
  const wrap=z=>z-120*Math.round(z/120)
  const blocks=[]
  function block(z){
    const g=group(scene)
    blocks.push({g,z})
    return g
  }
  scene.fog=new T.FogExp2(0x543470,.031)
  const far=group(scene), skyline=batches(far)
  const moon=mesh(far,'ball',0xffde96,-6,25,-103,10,10,10,true)
  moon.material.fog=false
  glow(far,-6,25,-102,60,0xff8e56,.75).material.fog=false
  for(let i=0;i<180;i++){
    const a=i*2.4,r=rand(55,90),h=rand(24,55)
    skyline.put('box',0x161431,r*sin(a),h/2-41,r*cos(a),rand(3,9),h,6)
  }
  skyline.finish()
  mesh(far,'box',0x101023,0,-32,0,180,1,180)
  for(let j=-4;j<=4;j++)mesh(far,'box',j%2?gold:cyan,j*1.7,-31.4,0,.09,.05,155,true)
  updates.push((t,eye,d)=>{
    far.position.z=-d
    for(const {g,z} of blocks){const dz=wrap(z+d);g.position.z=dz-d;g.visible=Math.abs(dz)<58}
  })
  const facades=colors.map((color,i)=>{
    const map=texture(512,c=>{
      c.fillStyle=['#101531','#1d1539','#111634','#100e26'][i];c.fillRect(0,0,512,512)
      for(let y=0;y<32;y++)for(let x=0;x<10;x++){
        c.globalAlpha=rand()<.32?rand(.45,1):rand(.04,.18)
        c.fillStyle=pick(['#ffe1ab','#9cb9ff','#8a9aff','#'+color.toString(16)])
        c.fillRect(x*51+5,y*16+3,42,8)
        c.fillStyle='#100f29';c.fillRect(x*51+25,y*16+3,2,8)
      }
      c.globalAlpha=1
      for(let k=0;k<5;k++){c.fillStyle='#090c22';c.fillRect(0,k*128,512,3)}
    })
    map.anisotropy=4
    return new T.MeshBasicMaterial({map})
  })
  const ads=['夜行','ORBIT','電脳','NOVA','星海','FLUX','音速','LUNA','未来','ECHO','流星','SKY']
  for(let s of [-1,1])for(let i=0;i<12;i++){
    const g=block(-i*10-4),j=(i+(s>0?1:0))%4,c=colors[j]
    const open=i>=4&&i<=6
    const edge=rand(5.2,8)+(open?14:0),h=rand(40,63)
    const b=batches(g)
    for(let k=0;k<3;k++){
      const building=new T.Mesh(shapes.box,facades[(j+k)%4])
      const height=k?rand(37,78):h
      building.scale.set(9,height,9.55)
      building.position.set(s*(edge+4.5+k*10),height/2-32,k?rand(-4,4):0)
      g.add(building)
    }
    for(const z of [-4.78,4.78]){
      b.put('box',c,edge*s,h/2-32,z,.105,h,.1,0,0,0,true)
      for(let k=0;k<4;k++)b.put('box',c,(edge+4.5)*s,h-32-k*.43,z,9,.12,.07,0,0,0,true)
    }
    for(let y=-25;y<h-32;y+=7){
      b.put('box',0x14142a,s*edge,y,0,.52,.64,9.7)
      b.put('box',c,s*(edge-.29),y,0,.06,.09,9.7,0,0,0,true)
    }
    b.finish()
    if(open)continue
    const panel=group(g,s*(edge-1.12),i%3===2?-2.6:3.9,1.1)
    panel.rotation.y=-s*1.02
    const label=ads[(i*2+(s>0?1:0))%ads.length]
    const vertical=s<0
    const w=vertical?2.6:5.3,ht=vertical?6.6:4.4
    mesh(panel,'box',0x130f2c,0,0,0,w+.19,ht+.19,.18)
    const ad=new T.Mesh(new T.PlaneGeometry(w,ht),new T.MeshBasicMaterial({map:signTexture(label,c,vertical,i)}))
    ad.position.z=.11;panel.add(ad)
    glow(panel,0,0,.25,8,c,.38)
    // Landing lights and suspended lane markers.
    for(let side of [-1,1]){
      mesh(g,'box',c,s*2.9,-1.2,side*2.5,.09,.05,2.6,true)
    }
  }
  const pad=block(0),p=batches(pad)
  p.put('box',0x222342,0,-.44,1,7,.86,5)
  for(let s of [-1,1]){
    p.put('box',cyan,s*3.4,0,1,.09,.05,5,0,0,0,true)
    for(let j=0;j<6;j++)p.put('box',gold,s*2,.01,j*.72-1,.64,.03,.15,0,s*.55,0,true)
  }
  p.finish()
  for(const [z,count] of [[-14,3],[-68,8],[-105,2]]){
    const gate=block(z-(count-1)*1.3),b=batches(gate)
    for(let i=0;i<count;i++){
      const c=colors[i%4]
      for(let j=0;j<8;j++){
        const a=j*pi/4
        b.put('box',0x111733,3.5*sin(a),1.6+3.5*cos(a),((count-1)/2-i)*2.6,3,.23,.44,0,0,-a)
        b.put('box',c,3.36*sin(a),1.6+3.36*cos(a),((count-1)/2-i)*2.6,2.68,.075,.45,0,0,-a,true)
      }
      for(const s of [-1,1])glow(gate,s*3.33,1.6,((count-1)/2-i)*2.6,2.9,c,.83)
    }
    b.finish()
  }
  plaza(block,updates,colors)
  cityTraffic(scene,updates,block,wrap,colors)
  fireworks(far,updates,colors,rand)
}

function signTexture(label,color,vertical,index){
  return texture(512,c=>{
    const ink='#'+color.toString(16).padStart(6,'0')
    const bg=c.createLinearGradient(0,0,512,512)
    bg.addColorStop(0,'#120d37');bg.addColorStop(1,'#360c43')
    c.fillStyle=bg;c.fillRect(0,0,512,512)
    c.strokeStyle=c.shadowColor=ink;c.shadowBlur=18;c.lineWidth=9
    c.strokeRect(10,10,492,492)
    c.textAlign='center';c.fillStyle='white'
    if(vertical){
      c.font='900 265px sans-serif'
      c.save();c.scale(1.43,.65);c.fillText(label[0],179,330);c.fillText(label[1],179,646);c.restore()
    }else{
      c.fillStyle=ink
      c.beginPath();c.arc(256,173,112,0,pi*2);c.fill()
      c.strokeStyle='#fff'
      c.beginPath();c.ellipse(256,173,192,45,index%2?.35:-.35,0,pi*2);c.stroke()
      c.fillStyle='white';c.font='900 108px Arial';c.fillText(label,256,419,450)
    }
    c.fillStyle=ink;c.font='bold 23px Arial';c.fillText('N E A R S C A P E   /   2 0 8 9',256,477)
    c.shadowBlur=0;c.fillStyle='#10143844'
    for(let y=0;y<512;y+=6)c.fillRect(0,y,512,2)
  })
}

function cityTraffic(scene,updates,block,wrap,colors){
  // Elevated rail crossings at two points along the route.
  for(const z of [-34,-94]){
    const track=block(z),b=batches(track)
    for(const s of [-1,1]){
      b.put('box',0x202337,0,4.2,s*.74,18,.3,.26)
      b.put('box',colors[0],0,4.2,s*.9,18,.095,.08,0,0,0,true)
    }
    b.finish()
    const train=group(track),cars=batches(train)
    for(let j=-2;j<=2;j++){
      const x=j*4.5
      cars.put('box',0x58447c,x,5.23,0,4.4,1.65,1.6)
      cars.put('box',colors[1],x,4.68,0,4.4,.09,1.67,0,0,0,true)
      for(let k=-2;k<=2;k++)cars.put('box',k%2?0xffc882:0xffecd2,x+.81*k,5.44,0,.68,.69,1.64,0,0,0,true)
    }
    cars.finish()
    updates.push(t=>train.position.x=((t*6-z*1.3)%48)-24)
  }
  for(let i=0;i<12;i++){
    const dir=i%2?1:-1,c=colors[Math.floor(i/2)%4]
    const car=group(scene),b=batches(car)
    car.rotation.y=dir>0?0:pi
    b.put('box',0x25254a,0,0,0,1.13,.34,2.1)
    b.put('rock',0x334571,0,.17,-.06,.59,.38,.91)
    b.put('box',c,0,-.12,0,1.18,.062,2.14,0,0,0,true)
    for(const s of [-1,1]){
      b.put('box',0xfffadc,s*.36,.03,1.06,.34,.085,.04,0,0,0,true)
      b.put('box',0xff3355,s*.34,.05,-1.06,.36,.1,.05,0,0,0,true)
      b.put('leaf',c,s*.37,-.08,-1.63,.083,.064,.79,0,0,0,true)
      glow(car,s*.36,.03,1.12,1.22,0x89eaff,.91)
    }
    b.finish()
    updates.push((t,eye,d)=>{
      const z=wrap(i*10+dir*t*5.1+d)
      car.position.set(-dir*1.93,1.28+.32*sin(i+t),z-d)
      car.rotation.z=.055*cos(i+t)
    })
  }
  // Moving streams of smaller vehicles far below the flight lane.
  const lanes=new T.InstancedMesh(shapes.box,bright,138),o=new T.Object3D()
  lanes.frustumCulled=false
  for(let i=0;i<lanes.count;i++)lanes.setColorAt(i,new T.Color(i%2?0xff4961:0xffedab))
  scene.add(lanes)
  updates.push((t,eye,d)=>{
    for(let i=0;i<lanes.count;i++){
      o.position.set((i%2?1:-1)*(.75+i%3*1.3),-8-7*(i%4),wrap(i*17+(i%2?1:-1)*t*12+d)-d)
      o.scale.set(.57,.19,1.78);o.updateMatrix();lanes.setMatrixAt(i,o.matrix)
    }
    lanes.instanceMatrix.needsUpdate=true
  })
}

function fireworks(parent,updates,colors,rand){
  const n=100,oct=new T.InstancedMesh(shapes.leaf,bright,4*n)
  parent.add(oct);oct.frustumCulled=false
  const obj=new T.Object3D(),v=[]
  for(let i=0;i<4*n;i++){
    const a=rand(0,pi*2),b=rand(-1,1),r=Math.sqrt(1-b*b)
    v.push(new T.Vector3(cos(a)*r,b,sin(a)*r).multiplyScalar(rand(3,6)))
    oct.setColorAt(i,new T.Color(i%7?colors[Math.floor(i/n)]:0xfffadd))
  }
  updates.push(t=>{
    for(let j=0;j<4;j++){
      const u=((t*.31+j*.25+.12)%1),f=Math.min(u*1.75,1)
      for(let i=j*n;i<(j+1)*n;i++){
        const dir=v[i],s=.12*(1-f*f)
        obj.position.set(j%2?3:-3,10+j*1.7-f*f*4,-27-3*j)
        obj.position.addScaledVector(dir,1-(1-f)**3)
        obj.quaternion.setFromUnitVectors(up,normal.copy(dir).normalize())
        obj.scale.set(s,s*(4-3*f),s);obj.updateMatrix();oct.setMatrixAt(i,obj.matrix)
      }
    }
    oct.instanceMatrix.needsUpdate=true
  })
  const up=new T.Vector3(0,1,0),normal=new T.Vector3()
}


function plaza(block,updates,colors){
  const hub=block(-50)
  const wheel=group(hub,-10,2,0)
  wheel.rotation.y=1.03
  const rim=group(wheel),b=batches(rim),cabins=[]
  for(let i=0;i<32;i++){
    const a=i*pi/16,c=colors[i%4]
    for(const r of [7.5,8.1]){
      b.put('box',c,r*sin(a),r*cos(a),0,1.61,.097,.12,0,0,-a,true)
    }
    b.put('box',i%2?0x54448a:0xebaaff,4*sin(a),4*cos(a),0,.044,8,.06,0,0,-a,true)
    if(i%2===0){
      const cabin=group(rim,8*sin(a),8*cos(a),0)
      mesh(cabin,'box',0x46206a,0,-.53,0,1.07,1.28,.87)
      mesh(cabin,'box',colors[i/2%4],0,-.44,0,1.09,.59,.89,true)
      cabins.push(cabin)
    }
  }
  b.finish()
  mesh(wheel,'rod',0xff7aa5,0,0,0,1,1,1,true).rotation.x=pi/2
  glow(wheel,0,0,.6,6,0xff428c)
  for(const s of [-1,1])mesh(wheel,'box',0x604597,s*3,-11,-.45,.58,23,.54).rotation.z=s*.27
  updates.push(t=>{
    rim.rotation.z=.14*t
    for(const cabin of cabins)cabin.rotation.z=-.14*t
  })
  const tower=group(hub,11,0,-2),steel=batches(tower)
  for(let i=0;i<24;i++){
    const y=i*1.8-25,r=5.7-i*.225
    for(let j=0;j<4;j++){
      const a=j*pi/2
      steel.put('box',i%3?0xff5536:0xffe0b8,r*sin(a),y,r*cos(a),r*2,.105,.1,0,a,0,true)
      steel.put('box',0xfe4834,r*sin(a),y+.9,r*cos(a),.123,Math.hypot(2*r,1.8),.12,0,a,Math.atan2(2*r,1.8)*(i%2?1:-1),true)
    }
  }
  for(const y of [2,12]){
    steel.put('rod',0x39204d,0,y,0,y===2?4:2,1.8,y===2?4:2)
    steel.put('rod',0xffc25d,0,y,0,y===2?4.1:2.1,.75,y===2?4.1:2.1,0,0,0,true)
  }
  steel.put('rod',0xff593a,0,20,0,.11,8,.11,0,0,0,true)
  steel.finish()
  const beacon=glow(tower,0,24,0,6,0xff3311)
  updates.push(t=>beacon.material.opacity=.6+.4*sin(t*5))
}
