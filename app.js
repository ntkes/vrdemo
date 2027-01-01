const $=s=>document.querySelector(s)
const renderer=new T.WebGLRenderer({antialias:true,alpha:false})
const canvas=renderer.domElement
document.body.prepend(canvas)
renderer.xr.enabled=true
renderer.xr.setReferenceSpaceType('local')
renderer.xr.setFramebufferScaleFactor(.9)
const camera=new T.PerspectiveCamera(64,1,.035,290)
const rig=new T.Group()
rig.position.y=1.55;rig.add(camera)
function resize(){
  if(renderer.xr.isPresenting)return
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));renderer.setSize(innerWidth,innerHeight)
}
resize();window.addEventListener('resize',resize)
const worlds=[world(false),world(true)],buttons=[...document.querySelectorAll('nav button')]
let active=0,yaw=0,pitch=0,drag,px=0,py=0,t=0,eye=1.55
function choose(index){
  active=index; yaw=pitch=px=py=t=0
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  $('small').textContent=index?'02　/　CITY':'01　/　FOREST'
  $('h1').textContent=index?'黄昏の大都会':'木漏れ日の森'
  tune()
}
buttons.forEach((b,i)=>b.onclick=()=>choose(i))
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];$('#hint').style.opacity=0
}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{
  if(drag){
    yaw+=(e.clientX-drag[0])*.005
    pitch=T.MathUtils.clamp(pitch+(e.clientY-drag[1])*.005,-1.52,1.52)
    drag=[e.clientX,e.clientY]
  }
  px=(e.clientX/innerWidth-.5)*.105;py=(.5-e.clientY/innerHeight)*.07
}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
let audio,filter,gain,playing=false
function tune(){
  if(!audio)return
  filter.frequency.setTargetAtTime(active?310:1700,audio.currentTime,.3)
  gain.gain.setTargetAtTime(playing?(active?.32:.095):0,audio.currentTime,.12)
}
$('#sound').onclick=()=>{
  if(!audio){
    audio=new AudioContext()
    const buf=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
    const data=buf.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.75+.25*sin(i/data.length*pi*4))
    const source=audio.createBufferSource();source.buffer=buf;source.loop=true
    filter=audio.createBiquadFilter();gain=audio.createGain();gain.gain.value=0
    source.connect(filter).connect(gain).connect(audio.destination);source.start()
  }
  audio.resume();playing=!playing;tune()
  $('#sound').setAttribute('aria-pressed',playing)
  $('#waves').setAttribute('d',playing?'M16 8q4 4 0 8m3-11q7 7 0 14':'m16 10 5 5m0-5-5 5')
}
for(let i=0;i<2;i++)renderer.xr.getController(i).addEventListener('selectstart',()=>choose(1-active))
$('#vr').onclick=async()=>{
  try{
    if(!navigator.xr)throw Error()
    const session=await navigator.xr.requestSession('immersive-vr')
    session.addEventListener('end',()=>{eye=1.55;requestAnimationFrame(resize)})
    camera.position.set(0,0,0);camera.rotation.set(0,0,0)
    await renderer.xr.setSession(session)
  }catch(err){
    $('dialog p').textContent=err.name==='NotAllowedError'?'VRの利用を許可して、もう一度お試しください。':'この環境ではVRを開始できません。QuestのブラウザでこのページをHTTPSまたはlocalhostから開いてください。PCではドラッグで360°見回せます。'
    $('dialog').showModal()
  }
}
let last
renderer.setAnimationLoop(now=>{
  t+=Math.min(.05,(now-(last??now))/1000);last=now
  if(!renderer.xr.isPresenting){
    camera.rotation.set(pitch,yaw,0,'YXZ')
    camera.position.lerp(new T.Vector3(px,py,0),.08)
  }
  rig.updateMatrixWorld()
  worlds[active].update(t,eye)
  renderer.render(worlds[active].scene,camera)
})
if(location.hash==='#city')choose(1)
